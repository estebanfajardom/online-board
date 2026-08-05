import { describe, expect, it } from "vitest";
import { MockModerationProvider } from "../src/moderation/mockModerationProvider.js";
describe("MockModerationProvider", () => {
    const provider = new MockModerationProvider();
    it("aprueba uploads normales", async () => {
        await expect(provider.moderate({ title: "Mi imagen", imageBuffer: Buffer.from("x") })).resolves.toEqual({ approved: true });
    });
    it("rechaza cuando el titulo contiene test-reject", async () => {
        await expect(provider.moderate({ title: "hola test-reject mundo", imageBuffer: Buffer.from("x") })).resolves.toEqual({
            approved: false,
            reason: "La moderacion mock rechazo esta imagen por el titulo."
        });
    });
});
