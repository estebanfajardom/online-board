import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import { BoardState } from "../src/board/boardState.js";

const { mockEnv } = vi.hoisted(() => ({
  mockEnv: {
    MAX_UPLOAD_SIZE_MB: 1,
    FREE_UPLOADS_PER_IP_PER_DAY: 10,
    RATE_LIMIT_BYPASS_IPS: [] as string[],
    DAILY_CAPACITY_RESET_TIMEZONE: "America/Bogota",
    CORS_ORIGIN: undefined,
    JWT_SECRET: "test-secret",
    JWT_EXPIRES_IN: "7d"
  }
}));

vi.mock("../src/config/env.js", () => ({
  env: mockEnv
}));

describe("auth middleware", () => {
  const authService = {
    register: vi.fn(),
    login: vi.fn(),
    verifyTokenOrNull: vi.fn()
  } as any;

  const uploadHistoryService = {
    listUserUploads: vi.fn()
  } as any;

  function buildApp() {
    return createApp({
      redis: { get: vi.fn(), multi: vi.fn() } as any,
      queueService: {
        getStatus: vi.fn().mockResolvedValue({ queued: 0, dailyCapacity: 1, slotsRemainingToday: 1 }),
        enqueue: vi.fn()
      } as any,
      storageService: { optimizeImage: vi.fn(), uploadObject: vi.fn(), deleteObject: vi.fn() } as any,
      moderationProvider: { moderate: vi.fn() } as any,
      boardState: new BoardState(),
      broadcaster: { applyViewerCounts: vi.fn(), broadcast: vi.fn() } as any,
      reportService: { addReport: vi.fn() } as any,
      rotationService: { checkSlots: vi.fn(), removeFlaggedItem: vi.fn() } as any,
      authService,
      uploadHistoryService
    });
  }

  beforeEach(() => {
    vi.clearAllMocks();
    uploadHistoryService.listUserUploads.mockResolvedValue([]);
  });

  it("permite acceder con token valido", async () => {
    authService.verifyTokenOrNull.mockReturnValue("user-1");

    const response = await request(buildApp())
      .get("/api/me/uploads")
      .set("Authorization", "Bearer jwt-valido");

    expect(response.status).toBe(200);
    expect(uploadHistoryService.listUserUploads).toHaveBeenCalledWith("user-1");
  });

  it("rechaza token invalido", async () => {
    authService.verifyTokenOrNull.mockReturnValue(null);

    const response = await request(buildApp())
      .get("/api/me/uploads")
      .set("Authorization", "Bearer jwt-invalido");

    expect(response.status).toBe(401);
    expect(response.body.error).toBe("Token invalido.");
  });

  it("rechaza requests sin token", async () => {
    const response = await request(buildApp()).get("/api/me/uploads");

    expect(response.status).toBe(401);
    expect(response.body.error).toBe("Token requerido.");
  });
});
