import { after } from "next/server";
import { getDb } from "@/lib/db";
import { authed, body, handler, json } from "@/lib/http";
import { createLocationSchema } from "@/lib/schemas";
import { createLocation, requestReviewSync } from "@/lib/location-service";
import { createScan, runLiveScan } from "@/lib/scan-service";
import { limitsFor } from "@/lib/plans";

export const GET = handler(async (req) => {
  const u = await authed(req);
  const db = getDb();
  const locations = await db.list("locations", { user_id: u.id }, { order: "created_at" });
  const out = await Promise.all(
    locations.map(async (l) => {
      const scans = await db.list("scans", { location_id: l.id, status: "done" }, { order: "finished_at", desc: true, limit: 1 });
      const pending = await db.count("reviews", { location_id: l.id, status: "draft" });
      return { location: l, latest: scans[0] ?? null, pendingReviews: pending };
    }),
  );
  return json({ items: out });
});

/** Konum ekle → ilk kelime için hemen canlı tarama + yorum senkronu (arka planda). */
export const POST = handler(async (req) => {
  const u = await authed(req);
  const b = await body(req, createLocationSchema);
  const loc = await createLocation(u, b.listing, b.city, b.keywords);
  const first = (await getDb().list("keywords", { location_id: loc.id }, { order: "created_at", limit: 1 }))[0];
  if (first) {
    const scan = await createScan({
      userId: u.id,
      locationId: loc.id,
      target: loc.listing,
      keyword: first.text,
      size: Math.min(loc.grid_size, limitsFor(u).maxGrid),
      radiusKm: loc.radius_km,
      mode: "live",
      isPublic: false,
    });
    after(async () => {
      await runLiveScan(scan.id);
      try {
        await requestReviewSync(loc);
      } catch (e) {
        console.warn("[location] yorum senkronu başlatılamadı", (e as Error).message);
      }
    });
  }
  return json({ location: loc }, 201);
});
