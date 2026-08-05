import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import { BoardState } from "../src/board/boardState.js";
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
    };
    const queueService = {
        enqueue: vi.fn(),
        getStatus: vi.fn().mockResolvedValue({ queued: 0, dailyCapacity: 1, slotsRemainingToday: 1 })
    };
    const storageService = {
        optimizeImage: vi.fn().mockResolvedValue({ buffer: Buffer.from("ok"), contentType: "image/jpeg" }),
        uploadObject: vi.fn().mockResolvedValue("http://local/image.jpg")
    };
    const moderationProvider = {
        moderate: vi.fn().mockResolvedValue({ approved: true })
    };
    const boardState = new BoardState();
    const broadcaster = { applyViewerCounts: vi.fn(), broadcast: vi.fn() };
    const reportService = { addReport: vi.fn() };
    const rotationService = { removeFlaggedItem: vi.fn() };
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
