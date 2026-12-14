import { getDb } from "./db";
import { HttpError } from "./http";
import { limitsFor } from "./plans";
import { draftMonthlyPosts, draftReviewReply, needsManualApproval } from "./ai";
import { assertBudget, COST, recordUsage, thisMonth } from "./budget";
import { getMaps } from "./providers";
import { createScan, postStandardScan, runLiveScan } from "./scan-service";
import { sendMail, mailLayout, escapeHtml } from "./mail";
import type { Listing, Location, Post, Review, Tone, User } from "./types";

export async function ownedLocation(user: User, id: string): Promise<Location> {
  const loc = await getDb().get("locations", id);
  if (!loc || loc.user_id !== user.id) throw new HttpError(404, "Konum bulunamadı");
  return loc;
}

export async function createLocation(user: User, listing: Listing, city: string, keywords: string[]): Promise<Location> {
  const db = getDb();
  const lim = limitsFor(user);
  const count = await db.count("locations", { user_id: user.id });
  if (count >= lim.locations) {
    throw new HttpError(403, lim.locations === 0 ? "Deneme süreniz bitti. Devam etmek için plan seçin." : "Planınızdaki konum sınırına ulaştınız.");
  }
  const loc = await db.insert("locations", {
    user_id: user.id,
    cid: listing.cid,
    place_id: listing.place_id ?? null,
    name: listing.title,
    category: listing.category ?? null,
    address: listing.address ?? null,
    city,
    lat: listing.lat,
    lng: listing.lng,
    listing,
    tone: "samimi",
    signature: `${listing.title} ekibi`,
    grid_size: Math.min(7, lim.maxGrid),
    radius_km: 2,
    checklist: {},
    reviews_task_id: null,
    reviews_synced_at: null,
  });
  const unique = [...new Set(keywords.map((k) => k.trim()).filter(Boolean))].slice(0, lim.keywordsPerLocation);
  if (unique.length) {
    await db.insertMany(
      "keywords",
      unique.map((text) => ({ location_id: loc.id, user_id: user.id, text })),
    );
  }
  return loc;
}

export async function updateLocation(
  user: User,
  loc: Location,
  patch: Partial<{ tone: Tone; signature: string; grid_size: number; radius_km: number }>,
) {
  const lim = limitsFor(user);
  if (patch.grid_size && patch.grid_size > lim.maxGrid) throw new HttpError(403, `Planınızda en fazla ${lim.maxGrid}×${lim.maxGrid} ızgara var.`);
  return getDb().update("locations", loc.id, patch);
}

export async function deleteLocation(loc: Location) {
  const db = getDb();
  const scans = await db.list("scans", { location_id: loc.id });
  for (const s of scans) {
    await db.removeWhere("scan_points", { scan_id: s.id });
    await db.remove("scans", s.id);
  }
  await db.removeWhere("keywords", { location_id: loc.id });
  await db.removeWhere("reviews", { location_id: loc.id });
  await db.removeWhere("posts", { location_id: loc.id });
  await db.remove("locations", loc.id);
}

export async function addKeyword(user: User, loc: Location, text: string) {
  const db = getDb();
  const lim = limitsFor(user);
  const existing = await db.list("keywords", { location_id: loc.id });
  if (existing.length >= lim.keywordsPerLocation) throw new HttpError(403, `Planınızda konum başına en fazla ${lim.keywordsPerLocation} anahtar kelime var.`);
  const t = text.trim().slice(0, 80);
  if (!t) throw new HttpError(400, "Anahtar kelime boş olamaz");
  if (existing.some((k) => k.text.toLocaleLowerCase("tr") === t.toLocaleLowerCase("tr"))) throw new HttpError(409, "Bu kelime zaten ekli");
  return db.insert("keywords", { location_id: loc.id, user_id: user.id, text: t });
}

/** Elle "şimdi tara": aylık kota + anlık mod. Tarama arka planda çalışır. */
export async function startManualScan(user: User, loc: Location, keyword: string) {
  const db = getDb();
  const lim = limitsFor(user);
  const month = thisMonth();
  const mine = await db.list("scans", { user_id: user.id, mode: "live" });
  const used = mine.filter((s) => s.created_at.startsWith(month)).length;
  if (used >= lim.manualScansPerMonth) throw new HttpError(429, "Bu ayki elle tarama hakkınız doldu. Haftalık otomatik tarama devam ediyor.");
  const kw = (await db.list("keywords", { location_id: loc.id })).find((k) => k.text === keyword);
  if (!kw) throw new HttpError(404, "Anahtar kelime bulunamadı");
  const size = Math.min(loc.grid_size, lim.maxGrid);
  const scan = await createScan({
    userId: user.id,
    locationId: loc.id,
    target: loc.listing,
    keyword,
    size,
    radiusKm: loc.radius_km,
    mode: "live",
    isPublic: false,
  });
  return scan;
}

export { runLiveScan };

/** Konum özeti: her kelime için son tarama + trend, en güncel rakipler. */
export async function locationOverview(loc: Location) {
  const db = getDb();
  const keywords = await db.list("keywords", { location_id: loc.id }, { order: "created_at" });
  const scans = await db.list("scans", { location_id: loc.id }, { order: "created_at", desc: true });
  const byKeyword = keywords.map((k) => {
    const ks = scans.filter((s) => s.keyword === k.text);
    const done = ks.filter((s) => s.status === "done");
    return {
      keyword: k,
      latest: done[0] ?? null,
      running: ks.find((s) => s.status === "queued" || s.status === "running" || s.status === "pending") ?? null,
      trend: done
        .slice(0, 12)
        .reverse()
        .map((s) => ({ at: s.finished_at ?? s.created_at, avg_rank: s.avg_rank, top3_pct: s.top3_pct })),
    };
  });
  const latestDone = scans.find((s) => s.status === "done");
  return { keywords: byKeyword, competitors: latestDone?.competitors ?? [], latestScanId: latestDone?.id ?? null };
}

// ---------------- Yorumlar ----------------

export async function requestReviewSync(loc: Location) {
  const maps = getMaps();
  if (maps.name !== "mock") await assertBudget(COST.reviewsTask);
  const { taskId, costUsd } = await maps.postReviewsTask(loc.listing);
  await recordUsage("reviews", 1, costUsd, loc.user_id);
  await getDb().update("locations", loc.id, { reviews_task_id: taskId });
  // Mock anında hazırdır; gerçek sağlayıcıda worker yoklar.
  if (maps.name === "mock") return collectReviews(loc.id);
  return { added: 0, pending: true };
}

export async function collectReviews(locationId: string): Promise<{ added: number; pending: boolean }> {
  const db = getDb();
  const loc = await db.get("locations", locationId);
  if (!loc?.reviews_task_id) return { added: 0, pending: false };
  const r = await getMaps().getReviewsTask(loc.reviews_task_id);
  if (!r.ready) return { added: 0, pending: true };
  const existing = new Set((await db.list("reviews", { location_id: loc.id })).map((x) => x.source_id));
  const fresh = r.items.filter((i) => !existing.has(i.source_id));
  const added: Review[] = [];
  for (const item of fresh) {
    // Sahibin zaten cevapladığı yorumlar "yayınlandı" olarak kaydedilir, taslak üretilmez.
    if (item.owner_answer) {
      added.push(
        await db.insert("reviews", {
          location_id: loc.id,
          user_id: loc.user_id,
          ...item,
          status: "published",
          draft_text: item.owner_answer,
          draft_model: "sahip",
        }),
      );
      continue;
    }
    const d = await draftReviewReply(item, loc);
    added.push(
      await db.insert("reviews", {
        location_id: loc.id,
        user_id: loc.user_id,
        ...item,
        status: "draft",
        draft_text: d.text,
        draft_model: d.model,
      }),
    );
  }
  await db.update("locations", loc.id, { reviews_task_id: null, reviews_synced_at: new Date().toISOString() });
  const needReply = added.filter((a) => a.status === "draft");
  if (needReply.length > 0) await notifyNewReviews(loc, needReply);
  return { added: added.length, pending: false };
}

async function notifyNewReviews(loc: Location, reviews: Review[]) {
  const user = await getDb().get("users", loc.user_id);
  if (!user) return;
  const neg = reviews.filter((r) => needsManualApproval(r.rating)).length;
  const items = reviews
    .slice(0, 5)
    .map((r) => `<li><b>${"★".repeat(r.rating)}</b> ${escapeHtml(r.author)}: ${escapeHtml(r.text.slice(0, 140))}</li>`)
    .join("");
  await sendMail(
    user.email,
    `${loc.name}: ${reviews.length} yeni yorum${neg ? ` (${neg} tanesi dikkat istiyor)` : ""}`,
    mailLayout(
      `${reviews.length} yeni yorum, cevap taslakları hazır`,
      `<ul>${items}</ul><p><a href="${process.env.APP_URL || "http://localhost:3900"}/panel/konum/${loc.id}/yorumlar">Taslakları onayla →</a></p>`,
    ),
  );
}

export async function ownedReview(user: User, id: string): Promise<Review> {
  const r = await getDb().get("reviews", id);
  if (!r || r.user_id !== user.id) throw new HttpError(404, "Yorum bulunamadı");
  return r;
}

export async function regenerateReply(review: Review) {
  const loc = await getDb().get("locations", review.location_id);
  if (!loc) throw new HttpError(404, "Konum bulunamadı");
  const d = await draftReviewReply(review, loc);
  return getDb().update("reviews", review.id, { draft_text: d.text, draft_model: d.model, status: "draft" });
}

// ---------------- Gönderiler ----------------

export function monthDates(month: string): string[] {
  return [1, 8, 15, 22].map((d) => `${month}-${String(d).padStart(2, "0")}`);
}

export async function generatePosts(loc: Location, month: string): Promise<Post[]> {
  if (!/^\d{4}-\d{2}$/.test(month)) throw new HttpError(400, "Ay biçimi YYYY-AA olmalı");
  const db = getDb();
  // Yayınlanmamış eski taslakları değiştir; yayınlananlar kalır.
  const old = await db.list("posts", { location_id: loc.id, month });
  for (const p of old) if (p.status !== "published") await db.remove("posts", p.id);
  const keep = old.filter((p) => p.status === "published").length;
  const { posts, model } = await draftMonthlyPosts(loc, month);
  const dates = monthDates(month);
  return db.insertMany(
    "posts",
    posts.slice(0, Math.max(0, 4 - keep)).map((p, i) => ({
      location_id: loc.id,
      user_id: loc.user_id,
      month,
      scheduled_for: dates[i + keep] ?? dates[dates.length - 1],
      ...p,
      status: "draft" as const,
      model,
    })),
  );
}

export async function ownedPost(user: User, id: string): Promise<Post> {
  const p = await getDb().get("posts", id);
  if (!p || p.user_id !== user.id) throw new HttpError(404, "Gönderi bulunamadı");
  return p;
}

// ---------------- Haftalık takip ----------------

export const WEEK_MS = 7 * 24 * 3600e3;

/** Vadesi gelen (son taraması 7 günden eski) kelimeler için standart kuyruk taraması aç. */
export async function scheduleDueScans(now = new Date(), maxPerTick = 20) {
  const db = getDb();
  const locations = await db.list("locations");
  let opened = 0;
  for (const loc of locations) {
    if (opened >= maxPerTick) break;
    const user = await db.get("users", loc.user_id);
    if (!user) continue;
    const lim = limitsFor(user, now);
    if (lim.locations === 0) continue; // deneme bitmiş: otomatik tarama yok
    const keywords = (await db.list("keywords", { location_id: loc.id })).slice(0, lim.keywordsPerLocation);
    const scans = await db.list("scans", { location_id: loc.id }, { order: "created_at", desc: true });
    for (const k of keywords) {
      if (opened >= maxPerTick) break;
      const last = scans.find((s) => s.keyword === k.text && s.status !== "failed");
      if (last && now.getTime() - new Date(last.created_at).getTime() < WEEK_MS) continue;
      const scan = await createScan({
        userId: loc.user_id,
        locationId: loc.id,
        target: loc.listing,
        keyword: k.text,
        size: Math.min(loc.grid_size, lim.maxGrid),
        radiusKm: loc.radius_km,
        mode: "standard",
        isPublic: false,
      });
      await postStandardScan(scan.id);
      opened++;
    }
  }
  return opened;
}

export async function scheduleDueReviewSyncs(now = new Date(), maxPerTick = 20) {
  const db = getDb();
  const locations = await db.list("locations");
  let n = 0;
  for (const loc of locations) {
    if (n >= maxPerTick) break;
    if (loc.reviews_task_id) {
      await collectReviews(loc.id);
      continue;
    }
    const user = await db.get("users", loc.user_id);
    if (!user || limitsFor(user, now).locations === 0) continue;
    if (loc.reviews_synced_at && now.getTime() - new Date(loc.reviews_synced_at).getTime() < WEEK_MS) continue;
    await requestReviewSync(loc);
    n++;
  }
  return n;
}
