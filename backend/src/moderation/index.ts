import { env } from "../config/env.js";
import { MockModerationProvider } from "./mockModerationProvider.js";
import type { ModerationProvider } from "./provider.js";

export function createModerationProvider(providerName = env.MODERATION_PROVIDER): ModerationProvider {
  if (providerName === "mock") {
    return new MockModerationProvider();
  }

  throw new Error(`Moderation provider no soportado: ${providerName}`);
}
