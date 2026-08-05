import type { Redis } from "ioredis";
import { calculateDailyCapacity, calculateSlotsRemainingToday } from "../utils/capacity.js";
import { calculateQueueScore, deserializeQueueItem, serializeQueueItem } from "../utils/queue.js";
import { queueKey, usedTodayKey, flaggedKey } from "../redis/keys.js";
import type { QueueItem, QueueStatus } from "../types.js";

export class QueueService {
  constructor(
    private readonly redis: Redis,
    private readonly timezone: string,
    private readonly slotCount: number,
    private readonly slotDurationSeconds: number
  ) {}

  async enqueue(item: QueueItem) {
    const key = queueKey(this.timezone);
    const payload = serializeQueueItem(item);
    const score = calculateQueueScore(item.createdAt, item.isPriority);

    await this.redis.zadd(key, score, payload);
    return { key, payload, score };
  }

  async removePayload(payload: string) {
    await this.redis.zrem(queueKey(this.timezone), payload);
  }

  async getQueueItems(): Promise<QueueItem[]> {
    const payloads = await this.redis.zrange(queueKey(this.timezone), 0, -1);
    const items: QueueItem[] = [];

    for (const payload of payloads) {
      const item = deserializeQueueItem(payload);
      const isFlagged = await this.redis.exists(flaggedKey(item.id));
      if (!isFlagged) {
        items.push(item);
      }
    }

    return items;
  }

  async consumeItems(items: QueueItem[]) {
    if (items.length === 0) {
      return;
    }

    const members = items.map((item) => serializeQueueItem(item));
    await this.redis.zrem(queueKey(this.timezone), ...members);
    await this.redis.incrby(usedTodayKey(this.timezone), items.length);
  }

  async getStatus(): Promise<QueueStatus> {
    const [queued, usedRaw] = await Promise.all([
      this.redis.zcard(queueKey(this.timezone)),
      this.redis.get(usedTodayKey(this.timezone))
    ]);
    const dailyCapacity = calculateDailyCapacity(this.slotCount, this.slotDurationSeconds);
    const usedToday = Number(usedRaw ?? "0");

    return {
      queued,
      dailyCapacity,
      slotsRemainingToday: calculateSlotsRemainingToday(dailyCapacity, usedToday)
    };
  }
}
