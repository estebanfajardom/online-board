import { beforeEach, describe, expect, it, vi } from "vitest";
import { BoardState } from "../src/board/boardState.js";
import { handleReactionAdd } from "../src/reactions/handleReactionAdd.js";
import type { SlotInstance } from "../src/types.js";

vi.mock("../src/config/env.js", () => ({
  env: {
    MAX_REACTIONS_PER_IP_PER_ITEM: 2
  }
}));

function buildSlot(slotId: string, itemId: string): SlotInstance {
  return {
    slotId,
    itemId,
    userId: null,
    title: itemId,
    description: itemId,
    imageUrl: `http://localhost/${itemId}.jpg`,
    isPriority: false,
    createdAt: "2026-08-05T00:00:00.000Z",
    expiresAt: Date.now() + 10000,
    reactions: { like: 0, fire: 0 },
    totalViews: 0,
    concurrentViewers: 0,
    flagged: false
  };
}

describe("handleReactionAdd", () => {
  let boardState: BoardState;
  const broadcaster = { broadcast: vi.fn() } as any;
  const socket = {
    emit: vi.fn(),
    handshake: {
      address: "127.0.0.1"
    }
  } as any;
  const getQueueStatus = vi.fn().mockResolvedValue({
    queued: 0,
    dailyCapacity: 1,
    slotsRemainingToday: 1
  });

  beforeEach(() => {
    vi.clearAllMocks();
    boardState = new BoardState();
    boardState.setSlots([buildSlot("slot-1", "item-1")]);
  });

  it("aplica la reaccion y hace broadcast cuando el cupo lo permite", async () => {
    const reactionService = {
      registerReaction: vi.fn().mockResolvedValue({ allowed: true, count: 1 })
    } as any;

    await handleReactionAdd({
      boardState,
      broadcaster,
      reactionService,
      socket,
      payload: { slotId: "slot-1", type: "like" },
      getQueueStatus
    });

    expect(boardState.getSlotById("slot-1")?.reactions.like).toBe(1);
    expect(broadcaster.broadcast).toHaveBeenCalled();
    expect(socket.emit).not.toHaveBeenCalledWith("reaction:error", expect.anything());
  });

  it("rechaza la reaccion al superar el tope sin hacer broadcast", async () => {
    const reactionService = {
      registerReaction: vi.fn().mockResolvedValue({ allowed: false, count: 3 })
    } as any;

    await handleReactionAdd({
      boardState,
      broadcaster,
      reactionService,
      socket,
      payload: { slotId: "slot-1", type: "fire" },
      getQueueStatus
    });

    expect(boardState.getSlotById("slot-1")?.reactions.fire).toBe(0);
    expect(broadcaster.broadcast).not.toHaveBeenCalled();
    expect(socket.emit).toHaveBeenCalledWith("reaction:error", {
      message: "Maximo 2 reacciones por foto."
    });
  });

  it("ignora la reaccion si el slot cambio de item mientras esperaba Redis", async () => {
    const reactionService = {
      registerReaction: vi.fn().mockImplementation(async () => {
        boardState.replaceSlot("slot-1", buildSlot("slot-1", "item-2"));
        return { allowed: true, count: 1 };
      })
    } as any;

    await handleReactionAdd({
      boardState,
      broadcaster,
      reactionService,
      socket,
      payload: { slotId: "slot-1", type: "like" },
      getQueueStatus
    });

    expect(boardState.getSlotById("slot-1")?.itemId).toBe("item-2");
    expect(boardState.getSlotById("slot-1")?.reactions.like).toBe(0);
    expect(broadcaster.broadcast).not.toHaveBeenCalled();
  });
});
