export type QueueItem = {
  id: string;
  userId?: string | null;
  title: string;
  description: string;
  imageUrl: string;
  uploaderIp: string;
  isPriority: boolean;
  createdAt: string;
};

export type ModerationResult = {
  approved: boolean;
  reason?: string;
};

export type SlotInstance = {
  slotId: string;
  itemId: string;
  userId?: string | null;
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
  totalViews: number;
  concurrentViewers: number;
  flagged: boolean;
};

export type QueueStatus = {
  queued: number;
  dailyCapacity: number;
  slotsRemainingToday: number;
};
