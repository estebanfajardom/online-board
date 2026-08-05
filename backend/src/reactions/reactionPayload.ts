import { z } from "zod";

export const reactionPayloadSchema = z.object({
  slotId: z.string().trim().min(1),
  type: z.enum(["like", "fire"])
});

export type ReactionPayload = z.infer<typeof reactionPayloadSchema>;
