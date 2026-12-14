import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
import { createSession, publicUser, verifyPassword } from "@/lib/auth-core";
import { sessionCookie } from "@/lib/auth";
import { addEvent, countEvents } from "@/lib/budget";
import { body, handler, HttpError, json } from "@/lib/http";
import { loginSchema } from "@/lib/schemas";

export const POST = handler(async (req) => {
  const b = await body(req, loginSchema);
  // Kaba kuvvet koruması: aynı e-postaya günde en fazla 20 hatalı deneme.
  if ((await countEvents("login_fail", b.email)) >= 20) throw new HttpError(429, "Çok fazla hatalı deneme. Yarın tekrar deneyin.");
  const user = await getDb().first("users", { email: b.email });
  if (!user || !verifyPassword(b.password, user.password_hash)) {
    await addEvent("login_fail", b.email);
    throw new HttpError(401, "E-posta veya şifre hatalı");
  }
  const token = await createSession(user.id, b.client === "mobile" ? "mobile" : "web");
  if (b.client === "mobile") return json({ user: publicUser(user), token });
  (await cookies()).set(sessionCookie(token));
  return json({ user: publicUser(user) });
});
