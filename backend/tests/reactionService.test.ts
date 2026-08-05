import { beforeEach, describe, expect, it, vi } from "vitest";
import { ReactionService } from "../src/reactions/reactionService.js";

vi.mock("../src/config/env.js", () => ({
  env: {
    MAX_REACTIONS_PER_IP_PER_ITEM: 2
  }
}));

class RedisStub {
  private readonly store = new Map<string, number>();
  private readonly ttls = new Map<string, number>();

  async get(key: string) {
    return this.store.has(key) ? String(this.store.get(key)) : null;
  }

  async incr(key: string) {
    const nextValue = (this.store.get(key) ?? 0) + 1;
    this.store.set(key, nextValue);
    return nextValue;
  }

  async expire(key: string, ttl: number) {
    this.ttls.set(key, ttl);
    return 1;
  }

  getTtl(key: string) {
    return this.ttls.get(key) ?? null;
  }
}

describe("ReactionService", () => {
  let redis: RedisStub;
  let reactionService: ReactionService;

  beforeEach(() => {
    redis = new RedisStub();
    reactionService = new ReactionService(redis as never);
  });

  it("permite reaccionar por debajo del tope y cuenta por item+ip", async () => {
    await expect(reactionService.registerReaction("item-1", "ip-a")).resolves.toEqual({
      allowed: true,
      count: 1
    });
    await expect(reactionService.registerReaction("item-1", "ip-a")).resolves.toEqual({
      allowed: true,
      count: 2
    });
  });

  it("rechaza la reaccion siguiente al llegar al tope sin seguir incrementando", async () => {
    await reactionService.registerReaction("item-1", "ip-a");
    await reactionService.registerReaction("item-1", "ip-a");

    await expect(reactionService.registerReaction("item-1", "ip-a")).resolves.toEqual({
      allowed: false,
      count: 3
    });

    await expect(redis.get("reactions:item-1:ip-a")).resolves.toBe("3");
  });

  it("mantiene el tope permitido incluso con llamadas concurrentes", async () => {
    const results = await Promise.all([
      reactionService.registerReaction("item-1", "ip-a"),
      reactionService.registerReaction("item-1", "ip-a"),
      reactionService.registerReaction("item-1", "ip-a")
    ]);

    expect(results.filter((result) => result.allowed)).toHaveLength(2);
    expect(results.filter((result) => !result.allowed)).toHaveLength(1);
    expect(redis.getTtl("reactions:item-1:ip-a")).toBe(2 * 60 * 60);
  });

  it("separa contadores por ip y por foto", async () => {
    await reactionService.registerReaction("item-1", "ip-a");
    await reactionService.registerReaction("item-1", "ip-a");

    await expect(reactionService.registerReaction("item-1", "ip-b")).resolves.toEqual({
      allowed: true,
      count: 1
    });
    await expect(reactionService.registerReaction("item-2", "ip-a")).resolves.toEqual({
      allowed: true,
      count: 1
    });
  });
});
