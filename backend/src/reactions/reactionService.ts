import type { Redis } from "ioredis";
import { env } from "../config/env.js";
import { reactionsPerItemIpKey } from "../redis/keys.js";

const REACTION_COUNTER_TTL_SECONDS = 2 * 60 * 60;

export class ReactionService {
  constructor(private readonly redis: Redis) {}

  async registerReaction(itemId: string, ipHash: string) {
    const key = reactionsPerItemIpKey(itemId, ipHash);
    const nextCount = await this.redis.incr(key);

    if (nextCount === 1) {
      await this.redis.expire(key, REACTION_COUNTER_TTL_SECONDS);
    }

    if (nextCount > env.MAX_REACTIONS_PER_IP_PER_ITEM) {
      return {
        allowed: false,
        count: nextCount
      };
    }

    return {
      allowed: true,
      count: nextCount
    };
  }
}
