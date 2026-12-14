import { getDb } from "@/lib/db";
import { authed, body, handler, json } from "@/lib/http";
import { patchReviewSchema } from "@/lib/schemas";
import { ownedReview } from "@/lib/location-service";

export const PATCH = handler(async (req, ctx: { params: Promise<{ id: string }> }) => {
  const u = await authed(req);
  const r = await ownedReview(u, (await ctx.params).id);
  const b = await body(req, patchReviewSchema);
  // Metin düzenlenirse onay sıfırlanır: kullanıcı son metni bilerek onaylamalı.
  const patch = b.draft_text && b.draft_text !== r.draft_text && !b.status ? { ...b, status: "draft" as const } : b;
  return json({ review: await getDb().update("reviews", r.id, patch) });
});
