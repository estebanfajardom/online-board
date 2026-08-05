import type { Redis } from "ioredis";
import { env } from "../config/env.js";
import { flaggedKey, reportsKey } from "../redis/keys.js";

export class ReportService {
  constructor(private readonly redis: Redis) {}

  async addReport(imageId: string) {
    const count = await this.redis.incr(reportsKey(imageId));
    let flagged = false;

    if (count >= env.REPORT_THRESHOLD) {
      flagged = true;
      await this.redis.set(flaggedKey(imageId), "1");
    }

    return { count, flagged };
  }
}
