import { cookies } from "next/headers";
import { destroySession, SESSION_COOKIE, tokenFromRequest } from "@/lib/auth-core";
import { handler, json } from "@/lib/http";

export const POST = handler(async (req) => {
  await destroySession(tokenFromRequest(req));
  (await cookies()).delete(SESSION_COOKIE);
  return json({ ok: true });
});
