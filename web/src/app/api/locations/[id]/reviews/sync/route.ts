import { authed, handler, HttpError, json } from "@/lib/http";
import { ownedLocation, requestReviewSync } from "@/lib/location-service";

export const POST = handler(async (req, ctx: { params: Promise<{ id: string }> }) => {
  const u = await authed(req);
  const loc = await ownedLocation(u, (await ctx.params).id);
  if (loc.reviews_task_id) return json({ added: 0, pending: true });
  // Aynı konum için en fazla saatte bir elle senkron.
  if (loc.reviews_synced_at && Date.now() - new Date(loc.reviews_synced_at).getTime() < 3600e3) {
    throw new HttpError(429, "Yorumlar az önce çekildi. Bir saat sonra tekrar deneyin.");
  }
  return json(await requestReviewSync(loc));
});
