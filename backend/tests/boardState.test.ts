import { describe, expect, it } from "vitest";
import { BoardState } from "../src/board/boardState.js";
import type { SlotInstance } from "../src/types.js";

function buildSlot(slotId: string): SlotInstance {
  return {
    slotId,
    itemId: slotId,
    userId: null,
    title: slotId,
    description: slotId,
    imageUrl: `http://localhost/${slotId}.jpg`,
    isPriority: false,
    createdAt: "2026-08-05T00:00:00.000Z",
    expiresAt: Date.now() + 10000,
    reactions: { like: 0, fire: 0 },
    totalViews: 0,
    concurrentViewers: 0,
    flagged: false
  };
}

describe("BoardState", () => {
  it("ordena numericamente los slot ids", () => {
    const boardState = new BoardState();

    boardState.replaceSlot("slot-10", buildSlot("slot-10"));
    boardState.replaceSlot("slot-2", buildSlot("slot-2"));

    expect(boardState.getSlots().map((slot) => slot.slotId)).toEqual(["slot-2", "slot-10"]);
  });
});
