import { Injectable } from "@nestjs/common";
import type { ThrottlerStorage } from "@nestjs/throttler";
import { StorageService } from "./storage.service";

/** Counts attempts in the database, because each server only sees some of them. */
@Injectable()
export class LoginLimitStorage implements ThrottlerStorage {
  constructor(private readonly storage: StorageService) {}

  async increment(key: string, ttl: number, limit: number) {
    const { db } = this.storage;
    await db.$executeRaw`delete from rate_limits where expires_at < now() - interval '1 hour'`;
    const [row] = await db.$queryRaw<Array<{ hits: number; left: number }>>`
      insert into rate_limits as r (key, hits, expires_at)
      values (${key}, 1, now() + make_interval(secs => ${ttl / 1000}::float8))
      on conflict (key) do update set
        hits = case when r.expires_at <= now() then 1 else r.hits + 1 end,
        expires_at = case when r.expires_at <= now() then excluded.expires_at else r.expires_at end
      returning hits, ceil(extract(epoch from expires_at - now()))::int as left`;
    const isBlocked = row!.hits > limit;
    return {
      totalHits: row!.hits,
      timeToExpire: row!.left,
      isBlocked,
      timeToBlockExpire: isBlocked ? row!.left : 0,
    };
  }
}
