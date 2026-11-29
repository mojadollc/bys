import { Injectable, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

// ─── Lua Scripts ──────────────────────────────────────────────────────────────
//
// CLAIM_SLOT: atomically set slot key to userId only if it does not exist.
//   KEYS[1] = slot lock key   e.g. slot:raffleId:slotNumber
//   ARGV[1] = userId
//   ARGV[2] = TTL in seconds
//   Returns 1 on success, 0 if already taken.
const CLAIM_SLOT_LUA = `
local existing = redis.call('GET', KEYS[1])
if existing then
  if existing == ARGV[1] then return 2 end  -- caller already owns it
  return 0                                   -- taken by someone else
end
redis.call('SET', KEYS[1], ARGV[1], 'EX', tonumber(ARGV[2]))
return 1
`;

// RELEASE_SLOT: delete slot key only if owned by userId.
//   Returns 1 on success, 0 if not owner.
const RELEASE_SLOT_LUA = `
local existing = redis.call('GET', KEYS[1])
if existing == ARGV[1] then
  redis.call('DEL', KEYS[1])
  return 1
end
return 0
`;

// EXTEND_SLOT: reset TTL only if owned by userId.
//   Returns 1 on success, 0 if not owner.
const EXTEND_SLOT_LUA = `
local existing = redis.call('GET', KEYS[1])
if existing == ARGV[1] then
  redis.call('EXPIRE', KEYS[1], tonumber(ARGV[2]))
  return 1
end
return 0
`;

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  readonly client: Redis;

  constructor(private config: ConfigService) {
    this.client = new Redis({
      host: this.config.get('REDIS_HOST', 'localhost'),
      port: this.config.get<number>('REDIS_PORT', 6379),
      password: this.config.get('REDIS_PASSWORD'),
      lazyConnect: true,
    });
    this.client.on('error', (err) => this.logger.error('Redis error', err));
  }

  async onModuleDestroy() {
    await this.client.quit();
  }

  async ping(): Promise<boolean> {
    try {
      return (await this.client.ping()) === 'PONG';
    } catch {
      return false;
    }
  }

  // ── Slot key helpers ────────────────────────────────────────────────────────

  slotKey(raffleId: string, slotNumber: number): string {
    return `slot:${raffleId}:${slotNumber}`;
  }

  slotSeqKey(raffleId: string): string {
    return `raffle:${raffleId}:ticket_seq`;
  }

  slotGridKey(raffleId: string): string {
    return `grid:${raffleId}`;
  }

  // ── Atomic slot operations ──────────────────────────────────────────────────

  /**
   * Atomically claim a slot for userId.
   * Returns: 1 = claimed, 0 = taken by other, 2 = already owned by caller
   */
  async claimSlot(raffleId: string, slotNumber: number, userId: string, ttlSeconds: number): Promise<number> {
    const key = this.slotKey(raffleId, slotNumber);
    const result = await this.client.eval(CLAIM_SLOT_LUA, 1, key, userId, String(ttlSeconds));
    return result as number;
  }

  /**
   * Release a slot — only succeeds if userId is the current owner.
   * Returns: 1 = released, 0 = not owner
   */
  async releaseSlot(raffleId: string, slotNumber: number, userId: string): Promise<number> {
    const key = this.slotKey(raffleId, slotNumber);
    const result = await this.client.eval(RELEASE_SLOT_LUA, 1, key, userId);
    return result as number;
  }

  /**
   * Extend TTL on a slot — only if userId is the current owner.
   */
  async extendSlot(raffleId: string, slotNumber: number, userId: string, ttlSeconds: number): Promise<number> {
    const key = this.slotKey(raffleId, slotNumber);
    const result = await this.client.eval(EXTEND_SLOT_LUA, 1, key, userId, String(ttlSeconds));
    return result as number;
  }

  /**
   * Get current owner of a slot (null = available).
   */
  async getSlotOwner(raffleId: string, slotNumber: number): Promise<string | null> {
    return this.client.get(this.slotKey(raffleId, slotNumber));
  }

  /**
   * Scan all live slot keys for a raffle and return a map of slotNumber → userId.
   */
  async getLiveSlots(raffleId: string): Promise<Map<number, string>> {
    const pattern = `slot:${raffleId}:*`;
    const map = new Map<number, string>();
    let cursor = '0';
    do {
      const [next, keys] = await this.client.scan(cursor, 'MATCH', pattern, 'COUNT', 200);
      cursor = next;
      if (keys.length) {
        const values = await this.client.mget(...keys);
        keys.forEach((k, i) => {
          const slotNum = parseInt(k.split(':')[2], 10);
          if (!isNaN(slotNum) && values[i]) map.set(slotNum, values[i]!);
        });
      }
    } while (cursor !== '0');
    return map;
  }

  /**
   * Publish a grid-update event so connected clients can refresh.
   */
  async publishGridUpdate(raffleId: string, payload: object): Promise<void> {
    await this.client.publish(`grid:${raffleId}`, JSON.stringify(payload));
  }
}
