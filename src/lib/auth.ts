import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { one, query } from "./db";
import { can } from "./permissions";
import { hitRateLimit, safeKeyHash } from "./rate-limit";
import { loginSchema } from "./validation";
import type { AdminUser, Permission, Role } from "./types";

export const SESSION_COOKIE = "fb_admin_session";
const SESSION_HOURS = 8;
const DUMMY_HASH = "$2b$12$C6UzMDM.H6dfI/f/IKxGhuLh2rY4Jf5xJ1x7z5H2qL7r0kQ3FJ8a2";

export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthError";
  }
}

export function hashToken(token: string): string {
  return createHash("sha256").update(`${process.env.SESSION_SECRET || "dev-session-secret"}:${token}`).digest("hex");
}

export function hashIp(ip: string): string {
  return createHash("sha256").update(`${process.env.SESSION_SECRET || "dev-session-secret"}:ip:${ip}`).digest("hex").slice(0, 40);
}

export async function getClientContext(): Promise<{ ip: string; ipHash: string; userAgent: string }> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for") || "";
  const ip = (forwarded.split(",")[0] || h.get("x-real-ip") || "0.0.0.0").trim().slice(0, 80);
  const userAgent = (h.get("user-agent") || "").slice(0, 300);
  return { ip, ipHash: hashIp(ip), userAgent };
}

export const getSessionUser = cache(async (): Promise<AdminUser | null> => {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token || token.length < 32) return null;
  try {
    const row = await one<AdminUser>(
      `select u.id, u.email, u.name, u.role, u.is_active, u.created_at, u.last_login_at
       from admin_sessions s join admin_users u on u.id = s.user_id
       where s.token_hash = $1 and s.expires_at > now() and u.is_active = true
       limit 1`,
      [hashToken(token)]
    );
    return row;
  } catch {
    return null;
  }
});

export async function requireUser(): Promise<AdminUser> {
  const user = await getSessionUser();
  if (!user) redirect("/admin/login");
  return user;
}

export async function requirePermission(permission: Permission): Promise<AdminUser> {
  const user = await requireUser();
  if (!can(user.role, permission)) redirect("/admin?denied=1");
  return user;
}

/** For server actions and route handlers: throws instead of redirecting. */
export async function requireActionPermission(permission: Permission): Promise<AdminUser> {
  const user = await getSessionUser();
  if (!user) throw new AuthError("Your session has ended. Sign in again.");
  if (!can(user.role, permission)) throw new AuthError("Your role does not allow this action.");
  return user;
}

export async function logActivity(input: {
  actor?: Pick<AdminUser, "id" | "email"> | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
  meta?: Record<string, unknown>;
}): Promise<void> {
  try {
    await query(
      `insert into activity_logs(actor_id, actor_email, action, entity_type, entity_id, summary, meta)
       values ($1,$2,$3,$4,$5,$6,$7)`,
      [
        input.actor?.id ?? null,
        input.actor?.email ?? "system",
        input.action,
        input.entityType,
        input.entityId ?? null,
        input.summary.slice(0, 500),
        JSON.stringify(input.meta ?? {}),
      ]
    );
  } catch (err) {
    console.error("[activity] failed to write log:", err instanceof Error ? err.message : err);
  }
}

export async function loginUser(input: { email: string; password: string; role?: never }): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Enter a valid email and password." };
  const { email, password } = parsed.data;
  const { ip, ipHash, userAgent } = await getClientContext();

  try {
    const emailLimit = await hitRateLimit("login-email", email, 8, 15 * 60, process.env.SESSION_SECRET);
    const ipLimit = await hitRateLimit("login-ip", ip, 20, 15 * 60, process.env.SESSION_SECRET);
    if (!emailLimit.allowed || !ipLimit.allowed) {
      return { ok: false, error: "Too many sign-in attempts. Wait 15 minutes and try again." };
    }
    const user = await one<AdminUser & { password_hash: string }>(
      "select id,email,name,role,is_active,password_hash from admin_users where email = $1 limit 1",
      [email]
    );
    const valid = await bcrypt.compare(password, user?.password_hash || DUMMY_HASH);
    if (!user || !user.is_active || !valid) {
      await logActivity({ actor: null, action: "login_failed", entityType: "auth", summary: `Failed sign-in for ${email}` });
      return { ok: false, error: "Email or password is incorrect." };
    }

    const token = randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + SESSION_HOURS * 60 * 60 * 1000);
    await query("delete from admin_sessions where expires_at < now()");
    await query(
      "insert into admin_sessions(user_id, token_hash, expires_at, ip_hash, user_agent) values ($1,$2,$3,$4,$5)",
      [user.id, hashToken(token), expiresAt.toISOString(), ipHash, userAgent]
    );
    await query("update admin_users set last_login_at = now() where id = $1", [user.id]);

    const store = await cookies();
    store.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      expires: expiresAt,
    });
    await logActivity({ actor: user, action: "login", entityType: "auth", entityId: user.id, summary: `${user.email} signed in` });
    return { ok: true };
  } catch (err) {
    console.error("[auth] login failed:", err instanceof Error ? err.message : err);
    return { ok: false, error: "Sign-in is temporarily unavailable. Try again shortly." };
  }
}

export async function logoutUser(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    try {
      await query("delete from admin_sessions where token_hash = $1", [hashToken(token)]);
    } catch {
      /* cookie is still cleared below */
    }
  }
  store.delete(SESSION_COOKIE);
}

export async function getAllUsers(): Promise<AdminUser[]> {
  const rows = await query<AdminUser>(
    "select id,email,name,role,is_active,created_at,last_login_at from admin_users order by created_at asc"
  );
  return rows.rows;
}

export function isRoleAllowed(role: string): role is Role {
  return ["owner", "admin", "editor", "booker", "viewer"].includes(role);
}

export { safeKeyHash };
