import Redis from "ioredis";

const globalForRedis = globalThis as unknown as {
  redis: Redis | undefined;
};

let redis: Redis | null = null;
let isConnected = false;

// Fallback in-memory cache if Redis is not available
class InMemoryCache {
  private cache = new Map<string, { value: string; expiresAt: number }>();

  async get(key: string): Promise<string | null> {
    const item = this.cache.get(key);
    if (!item) return null;
    if (Date.now() > item.expiresAt) {
      this.cache.delete(key);
      return null;
    }
    return item.value;
  }

  async set(key: string, value: string, mode?: "EX", duration?: number): Promise<string> {
    const expiresAt = mode === "EX" && duration ? Date.now() + duration * 1000 : Infinity;
    this.cache.set(key, { value, expiresAt });
    return "OK";
  }

  async del(key: string | string[]): Promise<number> {
    const keys = Array.isArray(key) ? key : [key];
    let deleted = 0;
    for (const k of keys) {
      if (this.cache.delete(k)) deleted++;
    }
    return deleted;
  }

  async keys(pattern: string): Promise<string[]> {
    // Basic glob pattern to regex converter for key invalidation
    const regex = new RegExp("^" + pattern.replace(/\*/g, ".*") + "$");
    const result: string[] = [];
    for (const key of this.cache.keys()) {
      if (regex.test(key)) result.push(key);
    }
    return result;
  }
}

const fallbackCache = new InMemoryCache();

if (process.env.REDIS_URL) {
  try {
    if (globalForRedis.redis) {
      redis = globalForRedis.redis;
      isConnected = redis.status === "ready" || redis.status === "connect";
    } else {
      redis = new Redis(process.env.REDIS_URL, {
        maxRetriesPerRequest: 1,
        connectTimeout: 5000,
        lazyConnect: true, // Don't block loading the module
      });
      globalForRedis.redis = redis;
    }

    redis.on("connect", () => {
      console.log("Redis connected successfully.");
      isConnected = true;
    });

    redis.on("ready", () => {
      console.log("Redis is ready.");
      isConnected = true;
    });

    redis.on("error", (err) => {
      console.error("Redis connection error:", err.message);
      isConnected = false;
    });

    redis.on("end", () => {
      console.log("Redis connection closed.");
      isConnected = false;
    });

    // Proactively try connecting
    redis.connect().catch((err) => {
      console.warn("Failed to connect to Redis on startup, using in-memory fallback:", err.message);
      isConnected = false;
    });
  } catch (error) {
    console.error("Failed to initialize Redis client:", error);
  }
} else {
  console.log("No REDIS_URL found in environment. Falling back to in-memory cache.");
}

export const cache = {
  async get(key: string): Promise<string | null> {
    if (redis && isConnected) {
      try {
        return await redis.get(key);
      } catch (err) {
        console.error("Redis get error, falling back to in-memory:", err);
      }
    }
    return await fallbackCache.get(key);
  },

  async set(key: string, value: string, expireSeconds?: number): Promise<void> {
    if (redis && isConnected) {
      try {
        if (expireSeconds) {
          await redis.set(key, value, "EX", expireSeconds);
        } else {
          await redis.set(key, value);
        }
        return;
      } catch (err) {
        console.error("Redis set error, falling back to in-memory:", err);
      }
    }
    await fallbackCache.set(key, value, expireSeconds ? "EX" : undefined, expireSeconds);
  },

  async del(key: string): Promise<void> {
    if (redis && isConnected) {
      try {
        await redis.del(key);
        return;
      } catch (err) {
        console.error("Redis del error, falling back to in-memory:", err);
      }
    }
    await fallbackCache.del(key);
  },

  async invalidatePattern(pattern: string): Promise<void> {
    if (redis && isConnected) {
      try {
        const keys = await redis.keys(pattern);
        if (keys.length > 0) {
          await redis.del(...keys);
        }
        return;
      } catch (err) {
        console.error("Redis keys/del error, falling back to in-memory:", err);
      }
    }
    const keys = await fallbackCache.keys(pattern);
    if (keys.length > 0) {
      await fallbackCache.del(keys);
    }
  },
};
