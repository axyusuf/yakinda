import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
import { createSession, hashPassword, publicUser } from "@/lib/auth-core";
import { sessionCookie } from "@/lib/auth";
import { hashKey, rateLimit } from "@/lib/budget";
import { body, clientIp, handler, HttpError, json } from "@/lib/http";
import { registerSchema } from "@/lib/schemas";

export const POST = handler(async (req) => {
  const b = await body(req, registerSchema);
  await rateLimit("register", hashKey(clientIp(req)), 10);
  const db = getDb();
  if (await db.first("users", { email: b.email })) throw new HttpError(409, "Bu e-posta ile kayıtlı bir hesap var");
  const trialDays = Number(process.env.TRIAL_DAYS) || 14;
  const user = await db.insert("users", {
    email: b.email,
    name: b.name,
    password_hash: hashPassword(b.password),
    plan: "esnaf",
    trial_ends_at: new Date(Date.now() + trialDays * 864e5).toISOString(),
  });
  const token = await createSession(user.id, b.client === "mobile" ? "mobile" : "web");
  if (b.client === "mobile") return json({ user: publicUser(user), token }, 201);
  (await cookies()).set(sessionCookie(token));
  return json({ user: publicUser(user) }, 201);
});
