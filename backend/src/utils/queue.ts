import { PRIORITY_WEIGHT_SECONDS } from "../config/constants.js";
import type { QueueItem } from "../types.js";

export function calculateQueueScore(createdAt: string, isPriority: boolean): number {
  const epochSeconds = Math.floor(new Date(createdAt).getTime() / 1000);
  return epochSeconds - (isPriority ? PRIORITY_WEIGHT_SECONDS : 0);
}

export function serializeQueueItem(item: QueueItem): string {
  return JSON.stringify(item);
}

export function deserializeQueueItem(payload: string): QueueItem {
  return JSON.parse(payload) as QueueItem;
}
