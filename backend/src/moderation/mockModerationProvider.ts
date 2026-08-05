import type { ModerationProvider } from "./provider.js";

export class MockModerationProvider implements ModerationProvider {
  async moderate(input: { title: string; imageBuffer: Buffer }) {
    void input.imageBuffer;

    if (input.title.toLowerCase().includes("test-reject")) {
      return {
        approved: false,
        reason: "La moderacion mock rechazo esta imagen por el titulo."
      };
    }

    return { approved: true };
  }
}
