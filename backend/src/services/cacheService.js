import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import Redis from "ioredis";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });

const MAX_MEMORY_ENTRIES = 2000;

class InMemoryCacheAdapter {
  constructor() {
    this.store = new Map();
  }

  async get(key) {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    // Refresh LRU order
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  async set(key, value, ttlSeconds = 120) {
    if (this.store.size >= MAX_MEMORY_ENTRIES) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) this.store.delete(oldestKey);
    }
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  async del(key) {
    this.store.delete(key);
  }

  async delByPrefix(prefix) {
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
      }
    }
  }
}

let sharedRedisInstance = null;

/**
 * Returns the singleton ioredis client configured for Upstash / managed Redis,
 * or null in test mode / when REDIS_URL is unset.
 */
export function getSharedRedisClient() {
  const redisUrl = (process.env.REDIS_URL || "").trim();
  if (!redisUrl || process.env.NODE_ENV === "test") return null;

  if (!sharedRedisInstance) {
    const useTls =
      redisUrl.startsWith("rediss://") || redisUrl.includes(".upstash.io");
    sharedRedisInstance = new Redis(redisUrl, {
      lazyConnect: false,
      enableOfflineQueue: false,
      connectTimeout: 5000,
      commandTimeout: 3000,
      maxRetriesPerRequest: 1,
      enableReadyCheck: true,
      ...(useTls ? { tls: { rejectUnauthorized: true } } : {}),
      retryStrategy: (times) => Math.min(times * 500, 5000),
    });

    sharedRedisInstance.on("ready", () => {
      console.log("[redis] Connected to Redis");
    });

    sharedRedisInstance.on("error", (err) => {
      console.warn("[redis] error (falling back to in-memory):", err.message);
    });
  }

  return sharedRedisInstance;
}

export async function closeRedisClient() {
  if (!sharedRedisInstance) return;
  const client = sharedRedisInstance;
  sharedRedisInstance = null;
  try {
    await Promise.race([
      client.quit(),
      new Promise((resolve) => setTimeout(resolve, 2000)),
    ]);
  } catch {
    // Ignore quit errors on shutdown
  } finally {
    client.disconnect();
  }
}

class RedisCacheAdapter {
  constructor(client) {
    this.client = client;
    this.fallback = new InMemoryCacheAdapter();
  }

  async get(key) {
    try {
      const raw = await this.client.get(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return this.fallback.get(key);
    }
  }

  async set(key, value, ttlSeconds = 120) {
    try {
      await this.client.set(key, JSON.stringify(value), "EX", ttlSeconds);
    } catch {
      await this.fallback.set(key, value, ttlSeconds);
    }
  }

  async del(key) {
    try {
      await this.client.del(key);
    } catch {
      await this.fallback.del(key);
    }
  }

  async delByPrefix(prefix) {
    await this.fallback.delByPrefix(prefix);
    try {
      let cursor = "0";
      do {
        const [nextCursor, keys] = await this.client.scan(
          cursor,
          "MATCH",
          `${prefix}*`,
          "COUNT",
          100,
        );
        cursor = nextCursor;
        if (keys.length > 0) {
          await this.client.del(...keys);
        }
      } while (cursor !== "0");
    } catch {
      // Fallback already cleared above
    }
  }
}

function createCacheService() {
  const client = getSharedRedisClient();
  const useRedis = Boolean(client);
  const adapter = useRedis
    ? new RedisCacheAdapter(client)
    : new InMemoryCacheAdapter();

  return {
    isRedisActive: () => useRedis,
    get: (key) => adapter.get(key),
    set: (key, value, ttlSeconds) => adapter.set(key, value, ttlSeconds),
    del: (key) => adapter.del(key),
    delByPrefix: (prefix) => adapter.delByPrefix(prefix),
    async getOrSet(key, ttlSeconds, fetcher) {
      const cached = await adapter.get(key);
      if (cached !== null && cached !== undefined) {
        return { data: cached, hit: true };
      }
      const fresh = await fetcher();
      if (fresh !== null && fresh !== undefined) {
        await adapter.set(key, fresh, ttlSeconds);
      }
      return { data: fresh, hit: false };
    },
  };
}

export const cacheService = createCacheService();
