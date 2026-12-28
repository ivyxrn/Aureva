import { getSharedRedisClient } from "../services/cacheService.js";

/**
 * In-memory sliding-window store for local development & single-instance runs.
 */
class MemoryRateLimitStore {
  constructor(windowMs) {
    this.windowMs = windowMs;
    this.hits = new Map();

    const timer = setInterval(() => {
      const cutoff = Date.now() - this.windowMs;
      for (const [key, timestamps] of this.hits.entries()) {
        const fresh = timestamps.filter((ts) => ts > cutoff);
        if (fresh.length === 0) this.hits.delete(key);
        else this.hits.set(key, fresh);
      }
    }, windowMs);
    if (typeof timer.unref === "function") timer.unref();
  }

  async consume(key, maxRequests) {
    const now = Date.now();
    const cutoff = now - this.windowMs;
    const recent = (this.hits.get(key) || []).filter((ts) => ts > cutoff);
    const remaining = Math.max(0, maxRequests - recent.length - 1);
    const oldest = recent[0] ?? now;
    const resetSec = Math.max(
      1,
      Math.ceil((oldest + this.windowMs - now) / 1000),
    );

    if (recent.length >= maxRequests) {
      return { allowed: false, remaining: 0, resetSec };
    }

    recent.push(now);
    this.hits.set(key, recent);
    return { allowed: true, remaining, resetSec };
  }
}

/**
 * Redis-backed distributed rate-limit store for horizontal scaling across instances.
 */
class RedisRateLimitStore {
  constructor(redis, windowMs) {
    this.redis = redis;
    this.windowMs = windowMs;
    this.fallback = new MemoryRateLimitStore(windowMs);
  }

  async consume(key, maxRequests) {
    try {
      const bucket = Math.floor(Date.now() / this.windowMs);
      const redisKey = `rl:${key}:${bucket}`;
      const count = await this.redis.incr(redisKey);
      if (count === 1) {
        await this.redis.pexpire(redisKey, this.windowMs);
      }
      const ttlMs = await this.redis.pttl(redisKey);
      const resetSec = Math.max(
        1,
        Math.ceil((ttlMs > 0 ? ttlMs : this.windowMs) / 1000),
      );
      return {
        allowed: count <= maxRequests,
        remaining: Math.max(0, maxRequests - count),
        resetSec,
      };
    } catch {
      return this.fallback.consume(key, maxRequests);
    }
  }
}

/**
 * Store-pluggable rate limiter emitting standard RateLimit-* and Retry-After headers.
 */
export function createRateLimiter({
  windowMs = 60_000,
  maxRequests = 60,
  keyPrefix = "api",
  message = "Too many requests. Please wait a moment and try again.",
} = {}) {
  const redis = getSharedRedisClient();
  const store = redis
    ? new RedisRateLimitStore(redis, windowMs)
    : new MemoryRateLimitStore(windowMs);

  return async function rateLimitMiddleware(req, res, next) {
    const identity = req.user?.id || req.ip || "anonymous";
    const key = `${keyPrefix}:${identity}`;
    const result = await store.consume(key, maxRequests);

    res.setHeader("RateLimit-Limit", String(maxRequests));
    res.setHeader("RateLimit-Remaining", String(result.remaining));
    res.setHeader("RateLimit-Reset", String(result.resetSec));

    if (!result.allowed) {
      res.setHeader("Retry-After", String(result.resetSec));
      return res.status(429).json({ error: message });
    }

    return next();
  };
}

export const RATE_LIMIT_TIERS = {
  authStrict: () =>
    createRateLimiter({
      windowMs: 60_000,
      maxRequests: 15,
      keyPrefix: "auth-strict",
      message: "Too many authentication attempts. Please wait a minute and try again.",
    }),
  aiCompute: () =>
    createRateLimiter({
      windowMs: 60_000,
      maxRequests: 12,
      keyPrefix: "ai-compute",
      message: "Too many AI analysis requests. Please wait a moment and try again.",
    }),
  standardCrud: () =>
    createRateLimiter({
      windowMs: 60_000,
      maxRequests: 90,
      keyPrefix: "crud",
      message: "Too many requests. Please slow down.",
    }),
  globalBaseline: () =>
    createRateLimiter({
      windowMs: 60_000,
      maxRequests: 240,
      keyPrefix: "global",
      message: "Rate limit exceeded. Please try again shortly.",
    }),
};
