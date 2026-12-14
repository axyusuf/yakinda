import { getDb } from "@/lib/db";
import { authed, body, handler, json } from "@/lib/http";
import { patchPostSchema } from "@/lib/schemas";
import { ownedPost } from "@/lib/location-service";

export const PATCH = handler(async (req, ctx: { params: Promise<{ id: string }> }) => {
  const u = await authed(req);
  const p = await ownedPost(u, (await ctx.params).id);
  const b = await body(req, patchPostSchema);
  return json({ post: await getDb().update("posts", p.id, b) });
});
