import { getRedisClient } from '../getRedisClient';

describe('getRedisClient without REDIS_URL', () => {
  const originalRedisUrl = process.env.REDIS_URL;

  beforeAll(() => {
    delete process.env.REDIS_URL;
  });

  afterAll(() => {
    if (originalRedisUrl === undefined) delete process.env.REDIS_URL;
    else process.env.REDIS_URL = originalRedisUrl;
  });

  it('uses a process-local store for values, TTLs, sets, and lock semantics', async () => {
    const store = await getRedisClient();
    if (!store) throw new Error('in-memory store was not created');

    const key = `memory-store-test:${Date.now()}`;
    await store.setEx(key, 60, 'value');
    expect(await store.get(key)).toBe('value');
    expect(await store.ttl(key)).toBeGreaterThan(0);

    expect(await store.set(`${key}:lock`, '1', { NX: true, EX: 30 })).toBe('OK');
    expect(await store.set(`${key}:lock`, '2', { NX: true, EX: 30 })).toBeNull();

    await store.sAdd(`${key}:members`, 'member');
    expect(await store.sMembers(`${key}:members`)).toEqual(['member']);
    expect(await store.ping()).toBe('PONG');
  });
});
