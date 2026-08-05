import type { Server as SocketIOServer, Socket } from "socket.io";
import type { BoardState } from "./boardState.js";
import type { QueueStatus } from "../types.js";

export class BoardBroadcaster {
  constructor(private readonly io: SocketIOServer, private readonly boardState: BoardState) {}

  syncSocketRooms(socket: Socket) {
    const activeRoomNames = new Set(this.boardState.getSlots().map((slot) => `slot:${slot.slotId}`));

    for (const roomName of socket.rooms) {
      if (roomName.startsWith("slot:") && !activeRoomNames.has(roomName)) {
        socket.leave(roomName);
      }
    }

    for (const roomName of activeRoomNames) {
      socket.join(roomName);
    }
  }

  applyViewerCounts() {
    const updated = this.boardState.getSlots().map((slot) => ({
      ...slot,
      concurrentViewers: this.io.sockets.adapter.rooms.get(`slot:${slot.slotId}`)?.size ?? 0
    }));
    this.boardState.setSlots(updated);
  }

  broadcast(queueStatus: QueueStatus) {
    this.applyViewerCounts();
    this.io.emit("board:state", this.boardState.toSnapshot(queueStatus));

    for (const socket of this.io.sockets.sockets.values()) {
      this.syncSocketRooms(socket);
    }
  }
}
