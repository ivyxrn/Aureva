import Redis from "ioredis";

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

class RedisCacheAdapter {
  constructor(redisUrl) {
    this.client = new Redis(redisUrl, {
      lazyConnect: true,
      maxRetriesPerRequest: 2,
      enableReadyCheck: true,
    });
    this.client.on("error", (err) => {
      console.warn("[cache] Redis error (falling back gracefully):", err.message);
    });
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
      await this.fallback.delByPrefix(prefix);
    }
  }
}

let sharedRedisInstance = null;

export function getSharedRedisClient() {
  const redisUrl = (process.env.REDIS_URL || "").trim();
  if (!redisUrl || process.env.NODE_ENV === "test") return null;
  if (!sharedRedisInstance) {
    sharedRedisInstance = new Redis(redisUrl, {
      lazyConnect: true,
      maxRetriesPerRequest: 2,
    });
    sharedRedisInstance.on("error", (err) => {
      console.warn("[redis] connection warning:", err.message);
    });
  }
  return sharedRedisInstance;
}

function createCacheService() {
  const redisUrl = (process.env.REDIS_URL || "").trim();
  const useRedis = Boolean(redisUrl && process.env.NODE_ENV !== "test");
  const adapter = useRedis
    ? new RedisCacheAdapter(redisUrl)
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
