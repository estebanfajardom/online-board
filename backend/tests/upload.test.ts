import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import { BoardBroadcaster } from "../src/board/broadcaster.js";
import { BoardState } from "../src/board/boardState.js";
import type { ModerationProvider } from "../src/moderation/provider.js";
import type { QueueService } from "../src/queue/queueService.js";
import type { ReportService } from "../src/services/reportService.js";
import type { StorageService } from "../src/storage/storageService.js";
import type { RotationService } from "../src/worker/rotationService.js";

vi.mock("../src/config/env.js", () => ({
  env: {
    MAX_UPLOAD_SIZE_MB: 1,
    FREE_UPLOADS_PER_IP_PER_DAY: 10,
    DAILY_CAPACITY_RESET_TIMEZONE: "America/Bogota",
    CORS_ORIGIN: undefined
  }
}));

describe("POST /api/images", () => {
  const redis = {
    get: vi.fn(),
    multi: vi.fn(() => ({
      incr: vi.fn().mockReturnThis(),
      expire: vi.fn().mockReturnThis(),
      exec: vi.fn()
    }))
  } as any;

  const queueService = {
    enqueue: vi.fn(),
    getStatus: vi.fn().mockResolvedValue({ queued: 0, dailyCapacity: 1, slotsRemainingToday: 1 })
  } as unknown as QueueService;

  const storageService = {
    optimizeImage: vi.fn().mockResolvedValue({ buffer: Buffer.from("ok"), contentType: "image/jpeg" }),
    uploadObject: vi.fn().mockResolvedValue("http://local/bucket/image.jpg"),
    deleteObject: vi.fn()
  } as unknown as StorageService;

  const moderationProvider = {
    moderate: vi.fn().mockResolvedValue({ approved: true })
  } as unknown as ModerationProvider;

  const boardState = new BoardState();
  const broadcaster = { applyViewerCounts: vi.fn(), broadcast: vi.fn() } as unknown as BoardBroadcaster;
  const reportService = { addReport: vi.fn() } as unknown as ReportService;
  const rotationService = { removeFlaggedItem: vi.fn() } as unknown as RotationService;

  beforeEach(() => {
    vi.clearAllMocks();
    redis.get.mockResolvedValue("0");
  });

  function buildApp() {
    return createApp({
      redis,
      queueService,
      storageService,
      moderationProvider,
      boardState,
      broadcaster,
      reportService,
      rotationService
    });
  }

  it("rechaza tipos invalidos", async () => {
    const app = buildApp();

    const response = await request(app)
      .post("/api/images")
      .field("title", "Demo")
      .field("description", "Desc")
      .attach("image", Buffer.from("abc"), { filename: "demo.gif", contentType: "image/gif" });

    expect(response.status).toBe(400);
    expect(response.body.error).toContain("JPG");
  });

  it("rechaza archivos demasiado grandes", async () => {
    const app = buildApp();

    const response = await request(app)
      .post("/api/images")
      .field("title", "Demo")
      .field("description", "Desc")
      .attach("image", Buffer.alloc(1024 * 1024 + 1), {
        filename: "demo.jpg",
        contentType: "image/jpeg"
      });

    expect(response.status).toBe(400);
    expect(response.body.error).toContain("1MB");
  });
});
