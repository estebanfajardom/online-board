import type { PrismaClient } from "@prisma/client";
import type { SlotInstance } from "../types.js";

export type UploadHistoryItem = {
  id: string;
  title: string;
  description: string;
  likes: number;
  fire: number;
  totalViews: number;
  uploadedAt: Date;
  removedAt: Date;
};

export class UploadHistoryService {
  constructor(private readonly prisma: PrismaClient) {}

  async listUserUploads(userId: string): Promise<UploadHistoryItem[]> {
    return this.prisma.uploadRecord.findMany({
      where: { userId },
      orderBy: { uploadedAt: "desc" },
      select: {
        id: true,
        title: true,
        description: true,
        likes: true,
        fire: true,
        totalViews: true,
        uploadedAt: true,
        removedAt: true
      }
    });
  }

  async recordCompletedUpload(slot: SlotInstance, removedAt: Date) {
    if (!slot.userId) {
      return;
    }

    await this.prisma.uploadRecord.create({
      data: {
        userId: slot.userId,
        title: slot.title,
        description: slot.description,
        likes: slot.reactions.like,
        fire: slot.reactions.fire,
        totalViews: slot.totalViews,
        uploadedAt: new Date(slot.createdAt),
        removedAt
      }
    });
  }
}
