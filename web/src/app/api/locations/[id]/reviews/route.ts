import { googleMapsUrl } from "@/lib/grid";
import { getDb } from "@/lib/db";
import { authed, handler, json } from "@/lib/http";
import { ownedLocation } from "@/lib/location-service";
import { needsManualApproval } from "@/lib/ai";

export const GET = handler(async (req, ctx: { params: Promise<{ id: string }> }) => {
  const u = await authed(req);
  const loc = await ownedLocation(u, (await ctx.params).id);
  const items = await getDb().list("reviews", { location_id: loc.id }, { order: "published_at", desc: true });
  return json({
    items: items.map((r) => ({ ...r, needs_attention: needsManualApproval(r.rating) })),
    syncing: Boolean(loc.reviews_task_id),
    synced_at: loc.reviews_synced_at,
    google_url: googleMapsUrl(loc),
  });
});
