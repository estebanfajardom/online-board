import { createServer } from "node:http";
import { Server as SocketIOServer } from "socket.io";
import { createApp } from "./app.js";
import { BoardBroadcaster } from "./board/broadcaster.js";
import { BoardState } from "./board/boardState.js";
import { env } from "./config/env.js";
import { createModerationProvider } from "./moderation/index.js";
import { redis } from "./redis/client.js";
import { QueueService } from "./queue/queueService.js";
import { ReportService } from "./services/reportService.js";
import { StorageService } from "./storage/storageService.js";
import { RotationService } from "./worker/rotationService.js";

async function bootstrap() {
  const storageService = new StorageService();
  await storageService.ensureBucketExists();

  const boardState = new BoardState();
  const queueService = new QueueService(
    redis,
    env.DAILY_CAPACITY_RESET_TIMEZONE,
    env.SLOT_COUNT,
    env.SLOT_DURATION_SECONDS
  );
  const moderationProvider = createModerationProvider();
  const reportService = new ReportService(redis);
  let broadcaster!: BoardBroadcaster;
  let rotationService!: RotationService;

  const httpServer = createServer(
    createApp({
      redis,
      queueService,
      storageService,
      moderationProvider,
      boardState,
      get broadcaster() {
        return broadcaster;
      },
      reportService,
      get rotationService() {
        return rotationService;
      }
    })
  );
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: env.CORS_ORIGIN ?? true
    }
  });

  broadcaster = new BoardBroadcaster(io, boardState);
  rotationService = new RotationService(redis, queueService, storageService, boardState, broadcaster);

  io.on("connection", async (socket) => {
    broadcaster.syncSocketRooms(socket);
    broadcaster.broadcast(await queueService.getStatus());

    socket.on("reaction:add", async (payload: { slotId: string; type: "like" | "fire" }) => {
      boardState.updateReaction(payload.slotId, payload.type);
      broadcaster.broadcast(await queueService.getStatus());
    });

    socket.on("disconnect", async () => {
      broadcaster.broadcast(await queueService.getStatus());
    });
  });

  await rotationService.start();

  httpServer.listen(env.PORT, () => {
    console.log(`Backend escuchando en http://localhost:${env.PORT}`);
  });
}

bootstrap().catch((error) => {
  console.error("No se pudo iniciar el backend", error);
  process.exit(1);
});
