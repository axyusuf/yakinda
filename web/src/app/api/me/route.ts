import { publicUser } from "@/lib/auth-core";
import { authed, handler, json } from "@/lib/http";

export const GET = handler(async (req) => {
  const u = await authed(req);
  return json({ user: publicUser(u) });
});
