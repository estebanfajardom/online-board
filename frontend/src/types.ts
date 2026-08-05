export type Slot = {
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

export type BoardState = {
  slots: Slot[];
  queueStatus: QueueStatus;
};

export type AuthUser = {
  id: string;
  nickname: string;
  email: string;
  createdAt: string;
};

export type UploadRecord = {
  id: string;
  title: string;
  description: string;
  likes: number;
  fire: number;
  totalViews: number;
  uploadedAt: string;
  removedAt: string;
};
