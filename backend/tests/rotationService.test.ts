import { beforeEach, describe, expect, it, vi } from "vitest";
import { BoardState } from "../src/board/boardState.js";
import { RotationService } from "../src/worker/rotationService.js";
import type { QueueItem, SlotInstance } from "../src/types.js";

vi.mock("../src/config/env.js", () => ({
  env: {
    SLOT_COUNT: 4,
    SLOT_DURATION_SECONDS: 120,
    MAX_PRIORITY_SLOTS_SIMULTANEOUS: 2,
    ROTATION_CHECK_INTERVAL_MS: 2000,
    ROTATION_LOCK_TTL_MS: 4000
  }
}));

function buildQueueItem(id: string, isPriority: boolean): QueueItem {
  return {
    id,
    title: id,
    description: id,
    imageUrl: `http://localhost/board/${id}.jpg`,
    uploaderIp: "hash",
    isPriority,
    createdAt: "2026-08-05T00:00:00.000Z"
  };
}

function buildSlot(slotId: string, itemId: string, expiresAt: number, isPriority = false): SlotInstance {
  return {
    slotId,
    itemId,
    title: itemId,
    description: itemId,
    imageUrl: `http://localhost/board/${itemId}.jpg`,
    isPriority,
    createdAt: "2026-08-05T00:00:00.000Z",
    expiresAt,
    reactions: { like: 0, fire: 0 },
    concurrentViewers: 0,
    flagged: false
  };
}

describe("RotationService", () => {
  let lockValue: string | null;

  const redis = {
    set: vi.fn(async (_key: string, value: string) => {
      if (lockValue) {
        return null;
      }
      lockValue = value;
      return "OK";
    }),
    eval: vi.fn(async (_script: string, _keys: number, _key: string, token: string) => {
      if (lockValue === token) {
        lockValue = null;
        return 1;
      }
      return 0;
    })
  } as any;

  const queueService = {
    getQueueItems: vi.fn(),
    consumeItems: vi.fn(),
    getStatus: vi.fn()
  } as any;

  const storageService = {
    deleteObject: vi.fn()
  } as any;

  const broadcaster = {
    broadcast: vi.fn()
  } as any;

  let boardState: BoardState;
  let rotationService: RotationService;

  beforeEach(() => {
    vi.clearAllMocks();
    lockValue = null;
    queueService.consumeItems.mockResolvedValue(undefined);
    queueService.getStatus.mockResolvedValue({ queued: 0, dailyCapacity: 10, slotsRemainingToday: 8 });
    boardState = new BoardState();
    rotationService = new RotationService(redis, queueService, storageService, boardState, broadcaster);
  });

  it("expira solo el slot vencido y rellena ese hueco", async () => {
    boardState.setSlots([
      buildSlot("slot-1", "active-1", 1000),
      buildSlot("slot-2", "active-2", 9000)
    ]);
    queueService.getQueueItems.mockResolvedValue([buildQueueItem("next-free", false)]);

    await rotationService.checkSlots(2000);

    expect(storageService.deleteObject).toHaveBeenCalledWith("active-1.jpg");
    expect(queueService.consumeItems).toHaveBeenCalledWith([buildQueueItem("next-free", false)]);
    expect(boardState.getSlotById("slot-1")?.itemId).toBe("next-free");
    expect(boardState.getSlotById("slot-2")?.itemId).toBe("active-2");
    expect(boardState.getSlotById("slot-2")?.expiresAt).toBe(9000);
  });

  it("rellena un slot vacio apenas aparece algo en cola", async () => {
    boardState.setSlots([buildSlot("slot-1", "active-1", 9000)]);
    queueService.getQueueItems.mockResolvedValue([buildQueueItem("fresh", false)]);

    await rotationService.checkSlots(3000);

    expect(storageService.deleteObject).not.toHaveBeenCalled();
    expect(boardState.getSlotById("slot-2")?.itemId).toBe("fresh");
    expect(queueService.consumeItems).toHaveBeenCalledWith([buildQueueItem("fresh", false)]);
  });

  it("no toca slots no vencidos cuando otro vence", async () => {
    boardState.setSlots([
      buildSlot("slot-1", "expired-priority", 1000, true),
      buildSlot("slot-2", "still-live", 5000, false)
    ]);
    queueService.getQueueItems.mockResolvedValue([
      buildQueueItem("queued-priority", true),
      buildQueueItem("queued-free", false)
    ]);

    await rotationService.checkSlots(2000);

    expect(storageService.deleteObject).toHaveBeenCalledTimes(1);
    expect(storageService.deleteObject).toHaveBeenCalledWith("expired-priority.jpg");
    expect(boardState.getSlotById("slot-2")?.itemId).toBe("still-live");
    expect(boardState.getSlotById("slot-2")?.expiresAt).toBe(5000);
    expect(boardState.getSlotById("slot-3")?.itemId).toBe("queued-free");
    expect(boardState.getSlotById("slot-1")?.itemId).toBe("queued-priority");
  });

  it("solo deja entrar una ejecucion al lock cuando dos chequeos compiten", async () => {
    boardState.setSlots([buildSlot("slot-1", "expired-1", 1000)]);

    let resolveDelete: (() => void) | undefined;
    storageService.deleteObject.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveDelete = resolve;
        })
    );

    const firstRun = rotationService.checkSlots(2000);
    await Promise.resolve();
    const secondRun = rotationService.checkSlots(2000);

    expect(redis.set).toHaveBeenCalledTimes(2);
    expect(storageService.deleteObject).toHaveBeenCalledTimes(1);
    expect(queueService.getQueueItems).not.toHaveBeenCalled();

    resolveDelete?.();
    await Promise.all([firstRun, secondRun]);

    expect(queueService.consumeItems).toHaveBeenCalledTimes(1);
    expect(redis.eval).toHaveBeenCalledTimes(1);
  });

  it("removeFlaggedItem respeta el mismo lock que el ciclo de rotacion", async () => {
    boardState.setSlots([buildSlot("slot-1", "flagged", 1000)]);

    let resolveDelete: (() => void) | undefined;
    storageService.deleteObject.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveDelete = resolve;
        })
    );

    const runningCheck = rotationService.checkSlots(2000);
    await Promise.resolve();

    await rotationService.removeFlaggedItem("flagged");

    expect(storageService.deleteObject).toHaveBeenCalledTimes(1);
    expect(storageService.deleteObject).toHaveBeenCalledWith("flagged.jpg");
    expect(queueService.getQueueItems).not.toHaveBeenCalled();

    resolveDelete?.();
    await runningCheck;

    expect(queueService.getQueueItems).toHaveBeenCalledTimes(1);
    expect(queueService.consumeItems).toHaveBeenCalledTimes(1);
    expect(boardState.getSlotById("slot-1")?.itemId).toBe("queued-priority");
  });
});
