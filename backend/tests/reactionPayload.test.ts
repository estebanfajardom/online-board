import { describe, expect, it } from "vitest";
import { reactionPayloadSchema } from "../src/reactions/reactionPayload.js";

describe("reactionPayloadSchema", () => {
  it("acepta payloads validos", () => {
    expect(reactionPayloadSchema.safeParse({ slotId: "slot-1", type: "like" }).success).toBe(true);
    expect(reactionPayloadSchema.safeParse({ slotId: "slot-1", type: "fire" }).success).toBe(true);
  });

  it("rechaza slotId vacio o tipos invalidos", () => {
    expect(reactionPayloadSchema.safeParse({ slotId: "", type: "like" }).success).toBe(false);
    expect(reactionPayloadSchema.safeParse({ slotId: "slot-1", type: "other" }).success).toBe(false);
  });
});
