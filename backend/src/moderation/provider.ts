import type { ModerationResult } from "../types.js";

export interface ModerationProvider {
  moderate(input: { title: string; imageBuffer: Buffer }): Promise<ModerationResult>;
}
