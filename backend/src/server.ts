import { createServer } from "node:http";
import { Server as SocketIOServer } from "socket.io";
import { AuthService } from "./auth/authService.js";
import { createApp } from "./app.js";
import { BoardBroadcaster } from "./board/broadcaster.js";
import { BoardState } from "./board/boardState.js";
import { env } from "./config/env.js";
import { prisma } from "./db/prisma.js";
import { UploadHistoryService } from "./history/uploadHistoryService.js";
import { createModerationProvider } from "./moderation/index.js";
import { createPrismaUserRepository } from "./prisma/userRepository.js";
import { redis } from "./redis/client.js";
import { QueueService } from "./queue/queueService.js";
import { handleReactionAdd } from "./reactions/handleReactionAdd.js";
import { reactionPayloadSchema } from "./reactions/reactionPayload.js";
import { ReactionService } from "./reactions/reactionService.js";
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
  const reactionService = new ReactionService(redis);
  const authService = new AuthService(createPrismaUserRepository(prisma));
  const uploadHistoryService = new UploadHistoryService(prisma);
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
      authService,
      uploadHistoryService,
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
  rotationService = new RotationService(
    redis,
    queueService,
    storageService,
    boardState,
    broadcaster,
    uploadHistoryService
  );

  io.on("connection", async (socket) => {
    broadcaster.syncSocketRooms(socket);
    broadcaster.broadcast(await queueService.getStatus());

    socket.on("reaction:add", async (payload: unknown) => {
      const parsedPayload = reactionPayloadSchema.safeParse(payload);
      if (!parsedPayload.success) {
        socket.emit("reaction:error", {
          message: "Payload invalido."
        });
        return;
      }

      try {
        await handleReactionAdd({
          boardState,
          broadcaster,
          reactionService,
          socket,
          payload: parsedPayload.data,
          getQueueStatus: () => queueService.getStatus()
        });
      } catch (error) {
        console.error("Error procesando reaction:add", error);
        socket.emit("reaction:error", {
          message: "Ocurrio un error, intenta de nuevo."
        });
      }
    });

    socket.on("disconnect", async () => {
      broadcaster.broadcast(await queueService.getStatus());
    });
  });

  await new Promise<void>((resolve, reject) => {
    httpServer.once("error", reject);
    httpServer.listen(env.PORT, () => {
      httpServer.removeListener("error", reject);
      console.log(`Backend escuchando en http://localhost:${env.PORT}`);
      resolve();
    });
  });

  // El worker de rotación solo arranca una vez el servidor confirmó el bind
  // del puerto — si dos instancias compiten por el mismo puerto, la que
  // pierde nunca debe quedar corriendo el ciclo de rotación como "zombie"
  // consumiendo la cola compartida de Redis sin servir nada.
  await rotationService.start();
}

bootstrap().catch((error) => {
  console.error("No se pudo iniciar el backend", error);
  process.exit(1);
});
