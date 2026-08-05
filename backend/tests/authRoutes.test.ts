import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import { AUTH_CONFLICT_MESSAGE, AuthConflictError, AuthInvalidCredentialsError } from "../src/auth/errors.js";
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

describe("auth routes", () => {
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
  });

  it("registra una cuenta validamente", async () => {
    authService.register.mockResolvedValue({
      id: "user-1",
      nickname: "parce",
      email: "parce@example.com",
      createdAt: new Date("2026-08-05T00:00:00.000Z")
    });

    const response = await request(buildApp()).post("/api/auth/register").send({
      nickname: "parce",
      email: "parce@example.com",
      password: "supersegura"
    });

    expect(response.status).toBe(201);
    expect(authService.register).toHaveBeenCalledWith({
      nickname: "parce",
      email: "parce@example.com",
      password: "supersegura"
    });
  });

  it("rechaza registro con password invalida", async () => {
    const response = await request(buildApp()).post("/api/auth/register").send({
      nickname: "parce",
      email: "parce@example.com",
      password: "123"
    });

    expect(response.status).toBe(400);
    expect(authService.register).not.toHaveBeenCalled();
  });

  it("rechaza nickname o email duplicados", async () => {
    authService.register.mockRejectedValue(new AuthConflictError());

    const response = await request(buildApp()).post("/api/auth/register").send({
      nickname: "parce",
      email: "parce@example.com",
      password: "supersegura"
    });

    expect(response.status).toBe(409);
    expect(response.body.error).toBe(AUTH_CONFLICT_MESSAGE);
  });

  it("inicia sesion cuando las credenciales son validas", async () => {
    authService.login.mockResolvedValue({
      token: "jwt-demo",
      user: {
        id: "user-1",
        nickname: "parce",
        email: "parce@example.com",
        createdAt: new Date("2026-08-05T00:00:00.000Z")
      }
    });

    const response = await request(buildApp()).post("/api/auth/login").send({
      email: "parce@example.com",
      password: "supersegura"
    });

    expect(response.status).toBe(200);
    expect(response.body.token).toBe("jwt-demo");
  });

  it("rechaza credenciales invalidas", async () => {
    authService.login.mockRejectedValue(new AuthInvalidCredentialsError());

    const response = await request(buildApp()).post("/api/auth/login").send({
      email: "parce@example.com",
      password: "mala"
    });

    expect(response.status).toBe(401);
    expect(response.body.error).toBe("Credenciales invalidas.");
  });
});
