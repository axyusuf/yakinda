import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { getDb } from "./db";
import { effectivePlan, isTrial, limitsFor } from "./plans";
import type { Session, User } from "./types";

export const SESSION_COOKIE = "yk_session";
export const SESSION_DAYS = 30;

export function hashPassword(pw: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(pw, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export function verifyPassword(pw: string, stored: string): boolean {
  const [alg, saltB64, hashB64] = stored.split("$");
  if (alg !== "scrypt" || !saltB64 || !hashB64) return false;
  const expected = Buffer.from(hashB64, "base64");
  const got = scryptSync(pw, Buffer.from(saltB64, "base64"), expected.length, { N: 16384, r: 8, p: 1 });
  return got.length === expected.length && timingSafeEqual(got, expected);
}

export function tokenId(token: string): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret && process.env.NODE_ENV === "production" && process.env.YAKINDA_ALLOW_DEV_SECRET !== "1") {
    throw new Error("SESSION_SECRET üretimde zorunlu");
  }
  return createHash("sha256")
    .update(`${secret || "dev-only-secret-change-me"}|${token}`)
    .digest("hex");
}

export async function createSession(userId: string, kind: Session["kind"]): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await getDb().insert("sessions", {
    id: tokenId(token),
    user_id: userId,
    kind,
    expires_at: new Date(Date.now() + SESSION_DAYS * 864e5).toISOString(),
  });
  return token;
}

export async function userFromToken(token: string | null | undefined): Promise<User | null> {
  if (!token || token.length < 20 || token.length > 200) return null;
  const db = getDb();
  const s = await db.get("sessions", tokenId(token));
  if (!s) return null;
  if (new Date(s.expires_at) < new Date()) {
    await db.remove("sessions", s.id);
    return null;
  }
  return db.get("users", s.user_id);
}

export async function destroySession(token: string | null | undefined) {
  if (!token) return;
  await getDb().remove("sessions", tokenId(token));
}

export function isAdmin(u: Pick<User, "email">): boolean {
  const admins = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return admins.includes(u.email.toLowerCase());
}

export function publicUser(u: User) {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    plan: effectivePlan(u),
    trial: isTrial(u),
    trial_ends_at: u.trial_ends_at,
    limits: limitsFor(u),
    is_admin: isAdmin(u),
  };
}
export type PublicUser = ReturnType<typeof publicUser>;

/** İstekten kullanıcı: mobil için "Authorization: Bearer", web için çerez. */
export function tokenFromRequest(req: Request): string | null {
  const h = req.headers.get("authorization");
  if (h?.startsWith("Bearer ")) return h.slice(7).trim();
  const cookie = req.headers.get("cookie") ?? "";
  const m = cookie.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([^;]+)`));
  return m ? decodeURIComponent(m[1]) : null;
}

export async function userFromRequest(req: Request): Promise<User | null> {
  return userFromToken(tokenFromRequest(req));
}

export function validEmail(e: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 200;
}
