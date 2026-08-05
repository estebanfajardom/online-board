export function calculateDailyCapacity(slotCount: number, slotDurationSeconds: number): number {
  return Math.floor(86400 / slotDurationSeconds) * slotCount;
}

export function calculateSlotsRemainingToday(
  dailyCapacity: number,
  usedToday: number
): number {
  return Math.max(dailyCapacity - usedToday, 0);
}
