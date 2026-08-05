import { config } from "dotenv";
import { z } from "zod";

config();
config({ path: "../.env" });

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  REDIS_URL: z.string().min(1),
  S3_ENDPOINT: z.string().url(),
  S3_REGION: z.string().min(1),
  S3_ACCESS_KEY_ID: z.string().min(1),
  S3_SECRET_ACCESS_KEY: z.string().min(1),
  S3_BUCKET: z.string().min(1),
  S3_FORCE_PATH_STYLE: z
    .string()
    .default("true")
    .transform((value) => value === "true"),
  SLOT_COUNT: z.coerce.number().int().positive().default(4),
  SLOT_DURATION_SECONDS: z.coerce.number().int().positive().default(120),
  MAX_PRIORITY_SLOTS_SIMULTANEOUS: z.coerce.number().int().nonnegative().default(2),
  DAILY_CAPACITY_RESET_TIMEZONE: z.string().min(1).default("America/Bogota"),
  FREE_UPLOADS_PER_IP_PER_DAY: z.coerce.number().int().positive().default(10),
  MAX_UPLOAD_SIZE_MB: z.coerce.number().positive().default(5),
  MODERATION_PROVIDER: z.string().default("mock"),
  REPORT_THRESHOLD: z.coerce.number().int().positive().default(3),
  ROTATION_LOCK_TTL_MS: z.coerce.number().int().positive().default(30000),
  CORS_ORIGIN: z.string().optional()
});

export const env = envSchema.parse(process.env);
