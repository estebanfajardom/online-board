import type { QueueItem } from "../types.js";

export function selectSlotsForRotation(
  queueItems: QueueItem[],
  slotCount: number,
  maxPrioritySlotsSimultaneous: number,
  currentPrioritySlots = 0
): QueueItem[] {
  const priorityItems = queueItems.filter((item) => item.isPriority);
  const freeItems = queueItems.filter((item) => !item.isPriority);
  const availablePrioritySlots = Math.max(maxPrioritySlotsSimultaneous - currentPrioritySlots, 0);
  const selectedPriorityItems = priorityItems.slice(0, availablePrioritySlots);
  const remainingSlots = Math.max(slotCount - selectedPriorityItems.length, 0);

  return [
    ...selectedPriorityItems,
    ...freeItems.slice(0, remainingSlots)
  ].slice(0, slotCount);
}
