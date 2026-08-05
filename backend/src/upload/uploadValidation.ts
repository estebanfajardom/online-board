import type { Request } from "express";
import multer from "multer";
import { ALLOWED_UPLOAD_MIME_TYPES } from "../config/constants.js";

export function createUploadMiddleware(maxUploadSizeBytes: number) {
  return multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: maxUploadSizeBytes
    },
    fileFilter: (_req, file, callback) => {
      if (!ALLOWED_UPLOAD_MIME_TYPES.has(file.mimetype)) {
        callback(new multer.MulterError("LIMIT_UNEXPECTED_FILE", "image"));
        return;
      }

      callback(null, true);
    }
  });
}

export function getRequesterIp(request: Request) {
  return request.ip || request.socket.remoteAddress || "unknown";
}
