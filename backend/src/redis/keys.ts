import { getQueueDateKey } from "../utils/time.js";

export function queueKey(timezone: string, date?: string) {
  return `queue:${date ?? getQueueDateKey(timezone)}`;
}

export function uploadsPerIpKey(timezone: string, ipHash: string, date?: string) {
  return `uploads:${date ?? getQueueDateKey(timezone)}:${ipHash}`;
}

export function usedTodayKey(timezone: string, date?: string) {
  return `capacity:used:${date ?? getQueueDateKey(timezone)}`;
}

export function reportsKey(id: string) {
  return `reports:${id}`;
}

export function flaggedKey(id: string) {
  return `flagged:${id}`;
}

export function reactionsPerItemIpKey(itemId: string, ipHash: string) {
  return `reactions:${itemId}:${ipHash}`;
}
