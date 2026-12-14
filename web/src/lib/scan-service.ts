import { getDb } from "./db";
import { assertBudget, COST, recordUsage } from "./budget";
import { computeMetrics, findRank, gridPoints, normalizeName, zoomForRadius } from "./grid";
import { getMaps } from "./providers";
import type { CompetitorStat, Listing, Scan, ScanPoint, TopEntry } from "./types";

export const TOP_KEEP = 10;

export async function mapLimit<T, R>(items: T[], limit: number, fn: (t: T, i: number) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i], i);
    }
  });
  await Promise.all(workers);
  return out;
}

function toTop(items: Listing[]): TopEntry[] {
  return items.slice(0, TOP_KEEP).map((l) => ({ cid: l.cid, title: l.title, rating: l.rating ?? null, reviews: l.reviews ?? null }));
}

export interface CreateScanOpts {
  userId: string | null;
  locationId: string | null;
  target: Listing;
  keyword: string;
  size: number;
  radiusKm: number;
  mode: Scan["mode"];
  isPublic: boolean;
  leadEmail?: string | null;
  ipHash?: string | null;
}

export async function createScan(o: CreateScanOpts): Promise<Scan> {
  const db = getDb();
  const pts = gridPoints(o.target.lat, o.target.lng, o.size, o.radiusKm);
  const scan = await db.insert("scans", {
    user_id: o.userId,
    location_id: o.locationId,
    keyword: o.keyword.trim(),
    grid_size: o.size,
    radius_km: o.radiusKm,
    zoom: zoomForRadius(o.radiusKm),
    center_lat: o.target.lat,
    center_lng: o.target.lng,
    target_cid: o.target.cid,
    target: o.target,
    status: "queued",
    mode: o.mode,
    is_public: o.isPublic,
    lead_email: o.leadEmail ?? null,
    ip_hash: o.ipHash ?? null,
    avg_rank: null,
    top3_pct: null,
    found_pct: null,
    competitors: [],
    cost_usd: 0,
    error: null,
    finished_at: null,
  });
  await db.insertMany(
    "scan_points",
    pts.map((p) => ({
      scan_id: scan.id,
      idx: p.idx,
      row: p.row,
      col: p.col,
      lat: p.lat,
      lng: p.lng,
      rank: null,
      top: [],
      task_id: null,
      status: "pending" as const,
    })),
  );
  return scan;
}

export async function scanPoints(scanId: string): Promise<ScanPoint[]> {
  return getDb().list("scan_points", { scan_id: scanId }, { order: "idx" });
}

/** Anlık tarama: her nokta için canlı sorgu (ücretsiz tarama ve "şimdi tara"). */
export async function runLiveScan(scanId: string): Promise<Scan | null> {
  const db = getDb();
  const scan = await db.get("scans", scanId);
  if (!scan || scan.status === "done") return scan;
  const points = (await scanPoints(scanId)).filter((p) => p.status === "pending");
  const maps = getMaps();
  try {
    if (maps.name !== "mock") await assertBudget(points.length * COST.liveSerp);
    await db.update("scans", scanId, { status: "running" });
    let cost = 0;
    let failed = 0;
    await mapLimit(points, 6, async (p) => {
      let items: Listing[] | null = null;
      for (let attempt = 0; attempt < 2 && !items; attempt++) {
        try {
          const r = await maps.rankAt({ keyword: scan.keyword, lat: p.lat, lng: p.lng, zoom: scan.zoom, hint: scan.target });
          cost += r.costUsd;
          items = r.items;
        } catch (e) {
          if (attempt === 1) console.warn("[scan] nokta başarısız", p.idx, (e as Error).message);
        }
      }
      if (!items) failed++;
      await db.update("scan_points", p.id, {
        rank: items ? findRank(items, scan.target) : null,
        top: items ? toTop(items) : [],
        status: "done",
      });
    });
    await recordUsage("maps_live", points.length, cost, scan.user_id);
    await db.update("scans", scanId, { cost_usd: Math.round((scan.cost_usd + cost) * 1e6) / 1e6 });
    if (points.length > 0 && failed === points.length) {
      return db.update("scans", scanId, { status: "failed", error: "Harita verisi alınamadı", finished_at: new Date().toISOString() });
    }
    return finalizeScan(scanId);
  } catch (e) {
    return db.update("scans", scanId, {
      status: "failed",
      error: (e as Error).message.slice(0, 300),
      finished_at: new Date().toISOString(),
    });
  }
}

/** Standart kuyruk: görevleri gönder, sonuçlar worker'ın yoklamasıyla gelir (haftalık takip). */
export async function postStandardScan(scanId: string): Promise<Scan | null> {
  const db = getDb();
  const scan = await db.get("scans", scanId);
  if (!scan || scan.status !== "queued") return scan;
  const points = await scanPoints(scanId);
  const maps = getMaps();
  if (maps.name !== "mock") await assertBudget(points.length * COST.taskSerp);
  const { taskIds, costUsd } = await maps.postRankTasks(
    points.map((p) => ({ keyword: scan.keyword, lat: p.lat, lng: p.lng, zoom: scan.zoom, hint: scan.target })),
  );
  await Promise.all(points.map((p, i) => db.update("scan_points", p.id, { task_id: taskIds[i] ?? null })));
  await recordUsage("maps_task", points.length, costUsd, scan.user_id);
  return db.update("scans", scanId, { status: "pending", cost_usd: costUsd });
}

/** Bekleyen görevleri yokla; hepsi geldiyse taramayı bitir. */
export async function pollScan(scanId: string): Promise<Scan | null> {
  const db = getDb();
  const scan = await db.get("scans", scanId);
  if (!scan || scan.status !== "pending") return scan;
  const maps = getMaps();
  const pending = (await scanPoints(scanId)).filter((p) => p.status === "pending" && p.task_id);
  await mapLimit(pending, 8, async (p) => {
    try {
      const r = await maps.getRankTask(p.task_id!);
      if (!r.ready) return;
      await db.update("scan_points", p.id, { rank: findRank(r.items, scan.target), top: toTop(r.items), status: "done" });
    } catch (e) {
      console.warn("[scan] görev okunamadı", p.task_id, (e as Error).message);
    }
  });
  const left = await db.count("scan_points", { scan_id: scanId, status: "pending" });
  if (left > 0) {
    // 24 saatten eski ve hâlâ bitmemiş tarama: eksik noktaları "yok" sayıp kapat.
    if (Date.now() - new Date(scan.created_at).getTime() > 24 * 3600e3) return finalizeScan(scanId);
    return scan;
  }
  return finalizeScan(scanId);
}

export function aggregateCompetitors(points: Pick<ScanPoint, "top">[], target: Pick<Listing, "cid" | "title">): CompetitorStat[] {
  const targetName = normalizeName(target.title);
  const map = new Map<string, CompetitorStat & { sum: number }>();
  for (const p of points) {
    p.top.forEach((e, i) => {
      if (e.cid === target.cid || normalizeName(e.title) === targetName) return;
      const s = map.get(e.cid) ?? { cid: e.cid, title: e.title, rating: e.rating, reviews: e.reviews, top3: 0, seen: 0, avg_rank: 0, sum: 0 };
      s.seen++;
      s.sum += i + 1;
      if (i < 3) s.top3++;
      map.set(e.cid, s);
    });
  }
  return [...map.values()]
    .map(({ sum, ...s }) => ({ ...s, avg_rank: Math.round((sum / s.seen) * 10) / 10 }))
    .sort((a, b) => b.top3 - a.top3 || b.seen - a.seen || a.avg_rank - b.avg_rank)
    .slice(0, 5);
}

export async function finalizeScan(scanId: string): Promise<Scan | null> {
  const db = getDb();
  const scan = await db.get("scans", scanId);
  if (!scan) return null;
  const points = await scanPoints(scanId);
  const m = computeMetrics(points.map((p) => (p.status === "done" ? p.rank : null)));
  // Hedef işletme sonuçlarda göründüyse konumun puan/yorum sayısını güncel tut (yorum hızı için).
  if (scan.location_id) {
    const own = points.flatMap((p) => p.top).find((t) => t.cid === scan.target_cid);
    if (own && (own.rating !== null || own.reviews !== null)) {
      const loc = await db.get("locations", scan.location_id);
      if (loc) {
        await db.update("locations", loc.id, {
          listing: { ...loc.listing, rating: own.rating ?? loc.listing.rating, reviews: own.reviews ?? loc.listing.reviews },
        });
      }
    }
  }
  return db.update("scans", scanId, {
    status: "done",
    avg_rank: m.avgRank,
    top3_pct: m.top3Pct,
    found_pct: m.foundPct,
    competitors: aggregateCompetitors(points, scan.target),
    finished_at: new Date().toISOString(),
  });
}

export async function scanWithPoints(scanId: string) {
  const scan = await getDb().get("scans", scanId);
  if (!scan) return null;
  return { scan, points: await scanPoints(scanId) };
}
