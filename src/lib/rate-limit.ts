import { createHash } from "node:crypto";
import { one } from "./db";

/** Pure in-memory fixed-window limiter used by unit tests and as a fail-safe reference. */
export function createMemoryLimiter() {
  const windows = new Map<string, { start: number; count: number }>();
  return function hit(key: string, limit: number, windowMs: number, now = Date.now()): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
    const cur = windows.get(key);
    let entry = cur;
    if (!entry || now - entry.start >= windowMs) {
      entry = { start: now, count: 0 };
      windows.set(key, entry);
    }
    entry.count += 1;
    const allowed = entry.count <= limit;
    return {
      allowed,
      remaining: Math.max(0, limit - entry.count),
      retryAfterSeconds: allowed ? 0 : Math.max(1, Math.ceil((entry.start + windowMs - now) / 1000)),
    };
  };
}

/** Database-backed fixed-window limiter so limits hold across serverless instances. */
export async function hitRateLimit(prefix: string, identifier: string, limit: number, windowSeconds: number, salt = ""): Promise<{ allowed: boolean; count: number }> {
  const key = `${prefix}:${createHash("sha256").update(`${salt}:${identifier}`).digest("hex").slice(0, 40)}`;
  const row = await one<{ count: number }>("select hit_rate_limit($1, $2) as count", [key, windowSeconds]);
  const count = row?.count ?? 0;
  return { allowed: count <= limit, count };
}

export function safeKeyHash(prefix: string, value: string, salt = ""): string {
  return `${prefix}:${createHash("sha256").update(`${salt}:${value}`).digest("hex").slice(0, 40)}`;
}
