export type Slot = {
  slotId: string;
  itemId: string;
  title: string;
  description: string;
  imageUrl: string;
  isPriority: boolean;
  createdAt: string;
  expiresAt: number;
  reactions: {
    like: number;
    fire: number;
  };
  concurrentViewers: number;
  flagged: boolean;
};

export type QueueStatus = {
  queued: number;
  dailyCapacity: number;
  slotsRemainingToday: number;
};

export type BoardState = {
  slots: Slot[];
  queueStatus: QueueStatus;
};
