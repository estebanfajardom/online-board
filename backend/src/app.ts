import express from "express";
import cors from "cors";
import multer from "multer";
import { z } from "zod";
import { AuthConflictError, AuthInvalidCredentialsError } from "./auth/errors.js";
import { requireAuth, resolveOptionalUserId } from "./auth/middleware.js";
import type { AuthService } from "./auth/authService.js";
import { loginSchema, registerSchema } from "./auth/schemas.js";
import { env } from "./config/env.js";
import type { UploadHistoryService } from "./history/uploadHistoryService.js";
import type { ModerationProvider } from "./moderation/provider.js";
import type { QueueService } from "./queue/queueService.js";
import type { StorageService } from "./storage/storageService.js";
import { createId, hashIp } from "./utils/hash.js";
import { getRequesterIp, createUploadMiddleware } from "./upload/uploadValidation.js";
import type { Redis } from "ioredis";
import { uploadsPerIpKey } from "./redis/keys.js";
import type { BoardState } from "./board/boardState.js";
import type { BoardBroadcaster } from "./board/broadcaster.js";
import type { ReportService } from "./services/reportService.js";
import type { RotationService } from "./worker/rotationService.js";

const uploadBodySchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(500),
  isPriority: z
    .union([z.literal("true"), z.literal("false"), z.undefined()])
    .transform((value) => value === "true")
});

type AppDeps = {
  redis: Redis;
  queueService: QueueService;
  storageService: StorageService;
  moderationProvider: ModerationProvider;
  boardState: BoardState;
  broadcaster: BoardBroadcaster;
  reportService: ReportService;
  rotationService: RotationService;
  authService: AuthService;
  uploadHistoryService: UploadHistoryService;
};

export function createApp(deps: AppDeps) {
  const app = express();
  const upload = createUploadMiddleware(env.MAX_UPLOAD_SIZE_MB * 1024 * 1024);

  app.use(
    cors({
      origin: env.CORS_ORIGIN ?? true
    })
  );
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.get("/api/queue/status", async (_req, res, next) => {
    try {
      res.json(await deps.queueService.getStatus());
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/board/state", async (_req, res, next) => {
    try {
      const queueStatus = await deps.queueService.getStatus();
      deps.broadcaster.applyViewerCounts();
      res.json(deps.boardState.toSnapshot(queueStatus));
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/auth/register", async (req, res, next) => {
    try {
      const parsedBody = registerSchema.safeParse(req.body);
      if (!parsedBody.success) {
        res.status(400).json({
          error: "Datos invalidos.",
          details: parsedBody.error.flatten()
        });
        return;
      }

      const user = await deps.authService.register(parsedBody.data);
      res.status(201).json({ user });
    } catch (error) {
      if (error instanceof AuthConflictError) {
        res.status(409).json({ error: error.message });
        return;
      }

      next(error);
    }
  });

  app.post("/api/auth/login", async (req, res, next) => {
    try {
      const parsedBody = loginSchema.safeParse(req.body);
      if (!parsedBody.success) {
        res.status(400).json({
          error: "Datos invalidos.",
          details: parsedBody.error.flatten()
        });
        return;
      }

      const result = await deps.authService.login(parsedBody.data);
      res.json(result);
    } catch (error) {
      if (error instanceof AuthInvalidCredentialsError) {
        res.status(401).json({ error: error.message });
        return;
      }

      next(error);
    }
  });

  app.get("/api/me/uploads", requireAuth(deps.authService), async (req, res, next) => {
    try {
      const uploads = await deps.uploadHistoryService.listUserUploads(req.authUserId!);
      res.json({ uploads });
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/images", (req, res, next) => {
    upload.single("image")(req, res, async (error) => {
      try {
        if (error instanceof multer.MulterError) {
          if (error.code === "LIMIT_FILE_SIZE") {
            res.status(400).json({
              error: `La imagen supera el maximo permitido de ${env.MAX_UPLOAD_SIZE_MB}MB.`
            });
            return;
          }

          res.status(400).json({
            error: "Solo se permiten imagenes JPG, PNG o WEBP."
          });
          return;
        }

        if (error) {
          throw error;
        }

        const parsedBody = uploadBodySchema.safeParse(req.body);
        if (!parsedBody.success) {
          res.status(400).json({
            error: "Datos invalidos.",
            details: parsedBody.error.flatten()
          });
          return;
        }

        if (!req.file) {
          res.status(400).json({ error: "La imagen es obligatoria." });
          return;
        }

        const requesterIp = getRequesterIp(req);
        const requesterIpHash = hashIp(requesterIp);
        const rateLimitKey = uploadsPerIpKey(env.DAILY_CAPACITY_RESET_TIMEZONE, requesterIpHash);
        const isBypassed = env.RATE_LIMIT_BYPASS_IPS.includes(requesterIp);
        const userId = resolveOptionalUserId(req, deps.authService);

        if (!isBypassed) {
          const currentUploads = await deps.redis.get(rateLimitKey);
          if (Number(currentUploads ?? "0") >= env.FREE_UPLOADS_PER_IP_PER_DAY) {
            res.status(429).json({
              error: `Limite diario alcanzado: maximo ${env.FREE_UPLOADS_PER_IP_PER_DAY} uploads por IP.`
            });
            return;
          }
        }

        const id = createId();
        const optimized = await deps.storageService.optimizeImage(req.file.buffer, req.file.mimetype);
        const objectKey = `${id}.${optimized.contentType.split("/")[1]}`;
        const imageUrl = await deps.storageService.uploadObject(
          objectKey,
          optimized.buffer,
          optimized.contentType
        );
        const moderation = await deps.moderationProvider.moderate({
          title: parsedBody.data.title,
          imageBuffer: optimized.buffer
        });

        if (!moderation.approved) {
          await deps.storageService.deleteObject(objectKey);
          res.status(400).json({
            error: moderation.reason ?? "La imagen fue rechazada por moderacion."
          });
          return;
        }

        const queueItem = {
          id,
          userId,
          title: parsedBody.data.title,
          description: parsedBody.data.description,
          imageUrl,
          uploaderIp: requesterIpHash,
          isPriority: parsedBody.data.isPriority,
          createdAt: new Date().toISOString()
        };

        await deps.queueService.enqueue(queueItem);
        if (!isBypassed) {
          await deps.redis.multi().incr(rateLimitKey).expire(rateLimitKey, 60 * 60 * 48).exec();
        }
        await deps.rotationService.checkSlots();

        res.status(201).json({
          item: queueItem
        });
      } catch (innerError) {
        next(innerError);
      }
    });
  });

  app.post("/api/images/:id/report", async (req, res, next) => {
    try {
      const result = await deps.reportService.addReport(req.params.id);
      if (result.flagged) {
        deps.boardState.flagSlotByItemId(req.params.id);
        await deps.rotationService.removeFlaggedItem(req.params.id);
        res.json(result);
        return;
      }
      const queueStatus = await deps.queueService.getStatus();
      deps.broadcaster.broadcast(queueStatus);
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(error);
    res.status(500).json({ error: "Error interno del servidor." });
  });

  return app;
}
