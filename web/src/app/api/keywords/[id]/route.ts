import { getDb } from "@/lib/db";
import { authed, handler, HttpError, json } from "@/lib/http";

export const DELETE = handler(async (req, ctx: { params: Promise<{ id: string }> }) => {
  const u = await authed(req);
  const db = getDb();
  const k = await db.get("keywords", (await ctx.params).id);
  if (!k || k.user_id !== u.id) throw new HttpError(404, "Kelime bulunamadı");
  await db.remove("keywords", k.id);
  return json({ ok: true });
});
