import type { Socket } from "socket.io";
import type { BoardBroadcaster } from "../board/broadcaster.js";
import type { BoardState } from "../board/boardState.js";
import { env } from "../config/env.js";
import { hashIp } from "../utils/hash.js";
import type { QueueStatus } from "../types.js";
import type { ReactionPayload } from "./reactionPayload.js";
import type { ReactionService } from "./reactionService.js";

type HandleReactionAddDeps = {
  boardState: BoardState;
  broadcaster: BoardBroadcaster;
  reactionService: ReactionService;
  socket: Socket;
  payload: ReactionPayload;
  getQueueStatus: () => Promise<QueueStatus>;
};

export async function handleReactionAdd({
  boardState,
  broadcaster,
  reactionService,
  socket,
  payload,
  getQueueStatus
}: HandleReactionAddDeps) {
  const slot = boardState.getSlotById(payload.slotId);
  if (!slot) {
    return;
  }

  const ipHash = hashIp(socket.handshake.address);
  const itemId = slot.itemId;
  const reactionResult = await reactionService.registerReaction(itemId, ipHash);

  if (!reactionResult.allowed) {
    socket.emit("reaction:error", {
      message: `Maximo ${env.MAX_REACTIONS_PER_IP_PER_ITEM} reacciones por foto.`
    });
    return;
  }

  const currentSlot = boardState.getSlotById(payload.slotId);
  if (!currentSlot || currentSlot.itemId !== itemId) {
    return;
  }

  boardState.updateReaction(payload.slotId, payload.type);
  broadcaster.broadcast(await getQueueStatus());
}
