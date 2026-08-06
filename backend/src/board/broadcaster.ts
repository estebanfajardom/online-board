import type { Server as SocketIOServer, Socket } from "socket.io";
import type { BoardState } from "./boardState.js";
import type { QueueStatus } from "../types.js";

export class BoardBroadcaster {
  constructor(private readonly io: SocketIOServer, private readonly boardState: BoardState) {}

  syncSocketRooms(socket: Socket) {
    const activeRoomNames = new Set(this.boardState.getSlots().map((slot) => `item:${slot.itemId}`));

    for (const roomName of socket.rooms) {
      if (roomName.startsWith("item:") && !activeRoomNames.has(roomName)) {
        socket.leave(roomName);
      }
    }

    for (const slot of this.boardState.getSlots()) {
      const roomName = `item:${slot.itemId}`;
      if (!socket.rooms.has(roomName)) {
        socket.join(roomName);
        this.boardState.incrementTotalViews(slot.itemId);
      }
    }
  }

  applyViewerCounts() {
    const updated = this.boardState.getSlots().map((slot) => ({
      ...slot,
      concurrentViewers: this.io.sockets.adapter.rooms.get(`item:${slot.itemId}`)?.size ?? 0
    }));
    this.boardState.setSlots(updated);
  }

  broadcast(queueStatus: QueueStatus) {
    for (const socket of this.io.sockets.sockets.values()) {
      this.syncSocketRooms(socket);
    }

    this.applyViewerCounts();
    this.io.emit("board:state", this.boardState.toSnapshot(queueStatus));
  }
}
