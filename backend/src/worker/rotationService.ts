import { randomUUID } from "node:crypto";
import type { Redis } from "ioredis";
import { env } from "../config/env.js";
import type { BoardBroadcaster } from "../board/broadcaster.js";
import type { BoardState } from "../board/boardState.js";
import type { QueueService } from "../queue/queueService.js";
import type { StorageService } from "../storage/storageService.js";
import type { QueueItem, SlotInstance } from "../types.js";
import type { UploadHistoryService } from "../history/uploadHistoryService.js";
import { selectSlotsForRotation } from "./selection.js";

const ROTATION_LOCK_KEY = "rotation:lock";
const RELEASE_LOCK_SCRIPT = `
if redis.call("get", KEYS[1]) == ARGV[1] then
  return redis.call("del", KEYS[1])
end
return 0
`;

export class RotationService {
  private intervalHandle?: NodeJS.Timeout;

  constructor(
    private readonly redis: Redis,
    private readonly queueService: QueueService,
    private readonly storageService: StorageService,
    private readonly boardState: BoardState,
    private readonly broadcaster: BoardBroadcaster,
    private readonly uploadHistoryService: UploadHistoryService
  ) {}

  async start() {
    await this.checkSlots();
    this.intervalHandle = setInterval(() => {
      this.checkSlots().catch((error) => {
        console.error("Error en el ciclo de rotacion", error);
      });
    }, env.ROTATION_CHECK_INTERVAL_MS);
  }

  stop() {
    if (this.intervalHandle) {
      clearInterval(this.intervalHandle);
    }
  }

  async checkSlots(now = Date.now()) {
    await this.withRotationLock(async () => {
      await this.reconcileSlots(now);
    });
  }

  async removeFlaggedItem(itemId: string) {
    await this.withRotationLock(async () => {
      const removedSlot = this.boardState.removeSlotByItemId(itemId);
      if (!removedSlot) {
        return;
      }

      await this.finalizeRemovedSlot(removedSlot, new Date());
      await this.fillSpecificSlots([removedSlot.slotId], Date.now());
    });
  }

  private async reconcileSlots(now: number) {
    const currentSlots = this.boardState.getSlots();
    const expiredSlots = currentSlots.filter((slot) => now >= slot.expiresAt);

    await Promise.all(
      expiredSlots.map(async (slot) => {
        this.boardState.removeSlotById(slot.slotId);
        await this.finalizeRemovedSlot(slot, new Date(now));
      })
    );

    const emptySlotIds = this.boardState.getEmptySlotIds(env.SLOT_COUNT);
    await this.fillSpecificSlots(emptySlotIds, now);
  }

  private async fillSpecificSlots(slotIds: string[], now: number) {
    if (slotIds.length === 0) {
      const queueStatus = await this.queueService.getStatus();
      this.broadcaster.broadcast(queueStatus);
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

    selected.forEach((item, index) => {
      this.boardState.replaceSlot(slotIds[index], this.toSlotInstance(item, slotIds[index], now));
    });

    const queueStatus = await this.queueService.getStatus();
    this.broadcaster.broadcast(queueStatus);
  }

  private toSlotInstance(item: QueueItem, slotId: string, now: number): SlotInstance {
    return {
      slotId,
      itemId: item.id,
      userId: item.userId,
      title: item.title,
      description: item.description,
      imageUrl: item.imageUrl,
      isPriority: item.isPriority,
      createdAt: item.createdAt,
      expiresAt: now + env.SLOT_DURATION_SECONDS * 1000,
      reactions: { like: 0, fire: 0 },
      totalViews: 0,
      concurrentViewers: 0,
      flagged: false
    };
  }

  private extractObjectKey(imageUrl: string) {
    const url = new URL(imageUrl);
    return url.pathname.split("/").slice(2).join("/");
  }

  private async finalizeRemovedSlot(slot: SlotInstance, removedAt: Date) {
    if (slot.userId) {
      try {
        await this.uploadHistoryService.recordCompletedUpload(slot, removedAt);
      } catch (error) {
        console.error("No se pudo persistir el historial del slot removido", {
          itemId: slot.itemId,
          slotId: slot.slotId,
          error
        });
      }
    }

    try {
      await this.storageService.deleteObject(this.extractObjectKey(slot.imageUrl));
    } catch (error) {
      console.error("No se pudo borrar la imagen del slot removido", {
        itemId: slot.itemId,
        slotId: slot.slotId,
        error
      });
    }
  }

  private async withRotationLock<T>(fn: () => Promise<T>) {
    const lockToken = randomUUID();
    const acquired = await this.redis.set(
      ROTATION_LOCK_KEY,
      lockToken,
      "PX",
      env.ROTATION_LOCK_TTL_MS,
      "NX"
    );
    if (!acquired) {
      return null;
    }

    try {
      return await fn();
    } finally {
      await this.redis.eval(RELEASE_LOCK_SCRIPT, 1, ROTATION_LOCK_KEY, lockToken);
    }
  }
}
