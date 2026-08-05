import type { Redis } from "ioredis";
import { env } from "../config/env.js";
import type { BoardBroadcaster } from "../board/broadcaster.js";
import type { BoardState } from "../board/boardState.js";
import type { QueueService } from "../queue/queueService.js";
import type { StorageService } from "../storage/storageService.js";
import type { QueueItem, SlotInstance } from "../types.js";
import { selectSlotsForRotation } from "./selection.js";

export class RotationService {
  private intervalHandle?: NodeJS.Timeout;

  constructor(
    private readonly redis: Redis,
    private readonly queueService: QueueService,
    private readonly storageService: StorageService,
    private readonly boardState: BoardState,
    private readonly broadcaster: BoardBroadcaster
  ) {}

  async start() {
    await this.rotate();
    this.intervalHandle = setInterval(() => {
      void this.rotate();
    }, env.SLOT_DURATION_SECONDS * 1000);
  }

  stop() {
    if (this.intervalHandle) {
      clearInterval(this.intervalHandle);
    }
  }

  async rotate() {
    const acquired = await this.redis.set("rotation:lock", "1", "PX", env.ROTATION_LOCK_TTL_MS, "NX");
    if (!acquired) {
      return;
    }

    try {
      await this.clearCurrentSlots();
      await this.fillSlots(env.SLOT_COUNT);
    } finally {
      await this.redis.del("rotation:lock");
    }
  }

  async removeFlaggedItem(itemId: string) {
    const removedSlot = this.boardState.removeSlotByItemId(itemId);
    if (!removedSlot) {
      return;
    }

    await this.storageService.deleteObject(this.extractObjectKey(removedSlot.imageUrl));
    await this.fillSpecificSlots([removedSlot.slotId]);
  }

  private async clearCurrentSlots() {
    const currentSlots = this.boardState.getSlots();
    await Promise.all(
      currentSlots.map((slot) => this.storageService.deleteObject(this.extractObjectKey(slot.imageUrl)))
    );
    this.boardState.setSlots([]);
  }

  private async fillSlots(requestedSlots: number) {
    const current = this.boardState.getSlots();
    const currentPrioritySlots = current.filter((slot) => slot.isPriority).length;
    const queueItems = await this.queueService.getQueueItems();
    const selected = selectSlotsForRotation(
      queueItems,
      requestedSlots,
      env.MAX_PRIORITY_SLOTS_SIMULTANEOUS,
      currentPrioritySlots
    );

    await this.queueService.consumeItems(selected);

    const nextSlots: SlotInstance[] = [
      ...current,
      ...selected.map((item, index) => this.toSlotInstance(item, current.length + index))
    ];

    this.boardState.setSlots(nextSlots);
    const queueStatus = await this.queueService.getStatus();
    this.broadcaster.broadcast(queueStatus);
  }

  private async fillSpecificSlots(slotIds: string[]) {
    if (slotIds.length === 0) {
      return;
    }

    const current = this.boardState.getSlots();
    const currentPrioritySlots = current.filter((slot) => slot.isPriority).length;
    const queueItems = await this.queueService.getQueueItems();
    const selected = selectSlotsForRotation(
      queueItems,
      slotIds.length,
      env.MAX_PRIORITY_SLOTS_SIMULTANEOUS,
      currentPrioritySlots
    );

    await this.queueService.consumeItems(selected);

    const insertedSlots = selected.map((item, index) => this.toSlotInstance(item, 0, slotIds[index]));
    this.boardState.setSlots(
      [...current, ...insertedSlots].sort((left, right) => left.slotId.localeCompare(right.slotId))
    );
    const queueStatus = await this.queueService.getStatus();
    this.broadcaster.broadcast(queueStatus);
  }

  private toSlotInstance(item: QueueItem, index: number, slotId = `slot-${index + 1}`): SlotInstance {
    return {
      slotId,
      itemId: item.id,
      title: item.title,
      description: item.description,
      imageUrl: item.imageUrl,
      isPriority: item.isPriority,
      createdAt: item.createdAt,
      reactions: { like: 0, fire: 0 },
      concurrentViewers: 0,
      flagged: false
    };
  }

  private extractObjectKey(imageUrl: string) {
    const url = new URL(imageUrl);
    return url.pathname.split("/").slice(2).join("/");
  }
}
