import { createClient, RedisClientType } from 'redis';

type RedisStore = {
  get(key: string): Promise<string | null>;
  setEx(key: string, seconds: number, value: string): Promise<string>;
  set(key: string, value: string, options?: { EX?: number; NX?: boolean }): Promise<string | null>;
  del(key: string): Promise<number>;
  exists(key: string): Promise<number>;
  ttl(key: string): Promise<number>;
  expire(key: string, seconds: number): Promise<number>;
  incr(key: string): Promise<number>;
  decr(key: string): Promise<number>;
  sAdd(key: string, member: string): Promise<number>;
  sMembers(key: string): Promise<string[]>;
  sRem(key: string, member: string): Promise<number>;
  scanIterator(options: { MATCH: string }): AsyncGenerator<string | string[]>;
  ping(): Promise<string>;
};

type StoredValue = {
  value: string;
  expiresAt: number | null;
};

type StoredSet = {
  value: Set<string>;
  expiresAt: number | null;
};

/**
 * Single-process store used when REDIS_URL is unset. Render's single web
 * instance can keep short-lived sessions, locks, rate limits, and caches here.
 */
class InMemoryRedis implements RedisStore {
  private readonly values = new Map<string, StoredValue>();
  private readonly sets = new Map<string, StoredSet>();

  pruneExpired(): void {
    const now = Date.now();
    for (const [key, value] of this.values) {
      if (value.expiresAt !== null && value.expiresAt <= now) this.values.delete(key);
    }
    for (const [key, set] of this.sets) {
      if (set.expiresAt !== null && set.expiresAt <= now) this.sets.delete(key);
    }
  }

  private removeExpired(key: string): void {
    const now = Date.now();
    const value = this.values.get(key);
    if (value?.expiresAt !== null && value?.expiresAt !== undefined && value.expiresAt <= now) {
      this.values.delete(key);
    }
    const set = this.sets.get(key);
    if (set?.expiresAt !== null && set?.expiresAt !== undefined && set.expiresAt <= now) {
      this.sets.delete(key);
    }
  }

  private has(key: string): boolean {
    this.removeExpired(key);
    return this.values.has(key) || this.sets.has(key);
  }

  async get(key: string): Promise<string | null> {
    this.removeExpired(key);
    return this.values.get(key)?.value ?? null;
  }

  async setEx(key: string, seconds: number, value: string): Promise<string> {
    this.sets.delete(key);
    this.values.set(key, { value, expiresAt: Date.now() + seconds * 1000 });
    return 'OK';
  }

  async set(key: string, value: string, options: { EX?: number; NX?: boolean } = {}): Promise<string | null> {
    if (options.NX && this.has(key)) return null;
    this.sets.delete(key);
    this.values.set(key, {
      value,
      expiresAt: options.EX === undefined ? null : Date.now() + options.EX * 1000,
    });
    return 'OK';
  }

  async del(key: string): Promise<number> {
    const removed = Number(this.values.delete(key)) + Number(this.sets.delete(key));
    return removed;
  }

  async exists(key: string): Promise<number> {
    return Number(this.has(key));
  }

  async ttl(key: string): Promise<number> {
    this.removeExpired(key);
    const entry = this.values.get(key) ?? this.sets.get(key);
    if (!entry) return -2;
    if (entry.expiresAt === null) return -1;
    return Math.max(0, Math.ceil((entry.expiresAt - Date.now()) / 1000));
  }

  async expire(key: string, seconds: number): Promise<number> {
    this.removeExpired(key);
    const expiresAt = Date.now() + seconds * 1000;
    const value = this.values.get(key);
    const set = this.sets.get(key);
    if (value) value.expiresAt = expiresAt;
    if (set) set.expiresAt = expiresAt;
    return Number(Boolean(value || set));
  }

  async incr(key: string): Promise<number> {
    this.removeExpired(key);
    if (this.sets.has(key)) throw new Error('Value is not an integer');
    const raw = this.values.get(key)?.value ?? '0';
    const current = Number(raw);
    if (!Number.isInteger(current)) throw new Error('Value is not an integer');
    const next = current + 1;
    const expiresAt = this.values.get(key)?.expiresAt ?? null;
    this.sets.delete(key);
    this.values.set(key, { value: String(next), expiresAt });
    return next;
  }

  async decr(key: string): Promise<number> {
    this.removeExpired(key);
    if (this.sets.has(key)) throw new Error('Value is not an integer');
    const raw = this.values.get(key)?.value ?? '0';
    const current = Number(raw);
    if (!Number.isInteger(current)) throw new Error('Value is not an integer');
    const next = current - 1;
    const expiresAt = this.values.get(key)?.expiresAt ?? null;
    this.sets.delete(key);
    this.values.set(key, { value: String(next), expiresAt });
    return next;
  }

  async sAdd(key: string, member: string): Promise<number> {
    this.removeExpired(key);
    if (this.values.has(key)) throw new Error('Key does not hold a set');
    const stored = this.sets.get(key) ?? { value: new Set<string>(), expiresAt: null };
    const size = stored.value.size;
    stored.value.add(member);
    this.values.delete(key);
    this.sets.set(key, stored);
    return Number(stored.value.size > size);
  }

  async sMembers(key: string): Promise<string[]> {
    this.removeExpired(key);
    return [...(this.sets.get(key)?.value ?? [])];
  }

  async sRem(key: string, member: string): Promise<number> {
    this.removeExpired(key);
    const stored = this.sets.get(key);
    if (!stored) return 0;
    const removed = Number(stored.value.delete(member));
    if (stored.value.size === 0) this.sets.delete(key);
    return removed;
  }

  async *scanIterator({ MATCH }: { MATCH: string }): AsyncGenerator<string> {
    const expression = new RegExp(
      `^${MATCH.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replaceAll('*', '.*').replaceAll('?', '.')}$`,
    );
    const keys = new Set([...this.values.keys(), ...this.sets.keys()]);
    for (const key of keys) {
      if (this.has(key) && expression.test(key)) yield key;
    }
  }

  async ping(): Promise<string> {
    return 'PONG';
  }
}

let redisClient: RedisClientType | null = null;
let isConnecting = false;
let memoryClient: InMemoryRedis | null = null;
let memoryCleanupTimer: ReturnType<typeof setInterval> | null = null;
/** Timestamp (ms) when we gave up on connecting. null = not in failed state. */
let connectionFailedAt: number | null = null;
/** How long to wait before retrying after a connection failure (ms). */
const RECONNECT_RETRY_INTERVAL = 60_000;

/**
 * Shared store factory. Uses Redis when configured and an in-memory store
 * otherwise, so a single-container deployment needs no Redis service.
 */
export async function getRedisClient(): Promise<RedisStore | null> {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) {
    if (!memoryClient) {
      memoryClient = new InMemoryRedis();
      memoryCleanupTimer = setInterval(() => memoryClient?.pruneExpired(), 60_000);
      memoryCleanupTimer.unref?.();
    }
    return memoryClient;
  }

  if (connectionFailedAt !== null) {
    if (Date.now() - connectionFailedAt < RECONNECT_RETRY_INTERVAL) {
      return null;
    }
    console.info('Redis retry interval elapsed, attempting reconnection...');
    connectionFailedAt = null;
    redisClient = null;
  }

  if (redisClient?.isOpen) {
    return redisClient;
  }

  if (isConnecting) {
    await new Promise((resolve) => setTimeout(resolve, 100));
    return redisClient?.isOpen ? redisClient : null;
  }

  try {
    isConnecting = true;
    redisClient = createClient({
      url: redisUrl,
      socket: {
        connectTimeout: 5000,
        reconnectStrategy: (retries: number) => {
          if (retries > 3) {
            console.warn('Redis connection failed after 3 retries');
            connectionFailedAt = Date.now();
            return new Error('Redis connection failed');
          }
          return Math.min(retries * 100, 1000);
        },
      },
    });

    redisClient.on('error', (err: Error) => {
      console.error('Redis error:', err.message);
    });

    await redisClient.connect();
    isConnecting = false;
    return redisClient;
  } catch (error) {
    console.warn('Failed to connect to Redis:', error instanceof Error ? error.message : 'Unknown error');
    isConnecting = false;
    connectionFailedAt = Date.now();
    return null;
  }
}
