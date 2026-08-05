import { describe, expect, it } from "vitest";
import { calculateQueueScore } from "../src/utils/queue.js";
describe("calculateQueueScore", () => {
    it("da prioridad siempre a items de pago", () => {
        const freeScore = calculateQueueScore("2026-08-05T12:00:00.000Z", false);
        const priorityScore = calculateQueueScore("2026-08-05T12:10:00.000Z", true);
        expect(priorityScore).toBeLessThan(freeScore);
    });
    it("mantiene FIFO dentro del mismo nivel", () => {
        const first = calculateQueueScore("2026-08-05T12:00:00.000Z", false);
        const second = calculateQueueScore("2026-08-05T12:00:05.000Z", false);
        expect(first).toBeLessThan(second);
    });
});
