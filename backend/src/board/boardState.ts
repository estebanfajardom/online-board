import type { QueueStatus, SlotInstance } from "../types.js";

export type BoardSnapshot = {
  slots: SlotInstance[];
  queueStatus: QueueStatus;
};

export class BoardState {
  private slots: SlotInstance[] = [];

  setSlots(slots: SlotInstance[]) {
    this.slots = slots;
  }

  getSlots() {
    return this.slots;
  }

  updateReaction(slotId: string, type: "like" | "fire") {
    this.slots = this.slots.map((slot) =>
      slot.slotId === slotId
        ? {
            ...slot,
            reactions: {
              ...slot.reactions,
              [type]: slot.reactions[type] + 1
            }
          }
        : slot
    );
  }

  flagSlotByItemId(itemId: string) {
    this.slots = this.slots.map((slot) =>
      slot.itemId === itemId ? { ...slot, flagged: true } : slot
    );
  }

  removeSlotByItemId(itemId: string) {
    const removedSlot = this.slots.find((slot) => slot.itemId === itemId) ?? null;
    this.slots = this.slots.filter((slot) => slot.itemId !== itemId);
    return removedSlot;
  }

  toSnapshot(queueStatus: QueueStatus): BoardSnapshot {
    return {
      slots: this.slots,
      queueStatus
    };
  }
}
