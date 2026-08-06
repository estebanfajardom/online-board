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

  getSlotById(slotId: string) {
    return this.slots.find((slot) => slot.slotId === slotId) ?? null;
  }

  replaceSlot(slotId: string, nextSlot: SlotInstance) {
    this.slots = this.slots.some((slot) => slot.slotId === slotId)
      ? this.slots.map((slot) => (slot.slotId === slotId ? nextSlot : slot))
      : [...this.slots, nextSlot];
    this.sortSlots();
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

  incrementTotalViews(itemId: string) {
    this.slots = this.slots.map((slot) =>
      slot.itemId === itemId
        ? {
            ...slot,
            totalViews: slot.totalViews + 1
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

  removeSlotById(slotId: string) {
    const removedSlot = this.getSlotById(slotId);
    this.slots = this.slots.filter((slot) => slot.slotId !== slotId);
    return removedSlot;
  }

  getEmptySlotIds(slotCount: number) {
    const occupied = new Set(this.slots.map((slot) => slot.slotId));
    return Array.from({ length: slotCount }, (_, index) => `slot-${index + 1}`).filter(
      (slotId) => !occupied.has(slotId)
    );
  }

  toSnapshot(queueStatus: QueueStatus): BoardSnapshot {
    return {
      slots: this.slots,
      queueStatus
    };
  }

  private sortSlots() {
    this.slots = [...this.slots].sort((left, right) => {
      const leftOrder = this.getSlotOrder(left.slotId);
      const rightOrder = this.getSlotOrder(right.slotId);

      if (leftOrder !== null && rightOrder !== null && leftOrder !== rightOrder) {
        return leftOrder - rightOrder;
      }

      return left.slotId.localeCompare(right.slotId);
    });
  }

  private getSlotOrder(slotId: string) {
    const match = /^slot-(\d+)$/.exec(slotId);
    return match ? Number.parseInt(match[1], 10) : null;
  }
}
