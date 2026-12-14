import type { Listing } from "../types";
import type { MapsProvider, RankQuery, RawReview } from "./types";

/**
 * DataForSEO sağlayıcısı.
 * - Maps SERP live:     /v3/serp/google/maps/live/advanced      (~$0.002/nokta, ~6 sn)
 * - Maps SERP standart: /v3/serp/google/maps/task_post + task_get (~$0.0006/nokta, ~45 dk)
 * - Yorumlar:           /v3/business_data/google/reviews/task_post + task_get
 * Belge: https://docs.dataforseo.com/v3/serp/google/maps/overview/
 */

const BASE = "https://api.dataforseo.com/v3";
const LANG = "tr";

interface DfsTask<T> {
  id: string;
  status_code: number;
  status_message: string;
  cost: number;
  result: T[] | null;
}
interface DfsResponse<T> {
  status_code: number;
  status_message: string;
  cost: number;
  tasks: DfsTask<T>[];
}

interface DfsMapsItem {
  type: string;
  title?: string;
  cid?: string | number;
  place_id?: string;
  category?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  rating?: { value?: number; votes_count?: number } | null;
  total_photos?: number;
  phone?: string;
  url?: string;
  domain?: string;
  work_hours?: { timetable?: unknown; current_status?: string } | null;
  is_claimed?: boolean;
  snippet?: string;
}

interface DfsReviewItem {
  type: string;
  review_id?: string;
  review_text?: string | null;
  original_review_text?: string | null;
  rating?: { value?: number } | null;
  timestamp?: string | null;
  profile_name?: string;
  owner_answer?: string | null;
}

export function mapMapsItem(it: DfsMapsItem): Listing | null {
  if (!it.title || typeof it.latitude !== "number" || typeof it.longitude !== "number") return null;
  return {
    cid: String(it.cid ?? it.place_id ?? it.title),
    place_id: it.place_id ?? null,
    title: it.title,
    category: it.category ?? null,
    address: it.address ?? null,
    lat: it.latitude,
    lng: it.longitude,
    rating: it.rating?.value ?? null,
    reviews: it.rating?.votes_count ?? null,
    photos: it.total_photos ?? null,
    phone: it.phone ?? null,
    website: it.url ?? (it.domain ? `https://${it.domain}` : null),
    has_hours: it.work_hours ? Boolean(it.work_hours.timetable || it.work_hours.current_status) : false,
    is_claimed: it.is_claimed ?? null,
    snippet: it.snippet ?? null,
  };
}

export function mapReviewItem(it: DfsReviewItem): RawReview | null {
  if (!it.review_id) return null;
  return {
    source_id: it.review_id,
    author: it.profile_name ?? "Google kullanıcısı",
    rating: Math.round(it.rating?.value ?? 0),
    text: (it.review_text ?? it.original_review_text ?? "").trim(),
    published_at: it.timestamp ? new Date(it.timestamp.replace(" +00:00", "Z")).toISOString() : null,
    owner_answer: it.owner_answer ?? null,
  };
}

export function createDataForSeo(login: string, password: string): MapsProvider {
  const auth = `Basic ${Buffer.from(`${login}:${password}`).toString("base64")}`;

  async function call<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<DfsResponse<T>> {
    const res = await fetch(`${BASE}${path}`, {
      method,
      headers: { Authorization: auth, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(60_000),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`DataForSEO HTTP ${res.status}`);
    const json = (await res.json()) as DfsResponse<T>;
    if (json.status_code !== 20000) throw new Error(`DataForSEO ${json.status_code}: ${json.status_message}`);
    return json;
  }

  function mapsTask(q: { keyword: string; lat: number; lng: number; zoom: number; depth: number }) {
    return {
      keyword: q.keyword,
      location_coordinate: `${q.lat.toFixed(6)},${q.lng.toFixed(6)},${q.zoom}z`,
      language_code: LANG,
      depth: q.depth,
    };
  }

  function itemsOf(task: DfsTask<{ items: DfsMapsItem[] | null }> | undefined): Listing[] {
    const items = task?.result?.[0]?.items ?? [];
    return items
      .filter((i) => i.type === "maps_search")
      .map(mapMapsItem)
      .filter((x): x is Listing => x !== null);
  }

  return {
    name: "dataforseo",
    async search(query, lat, lng) {
      const json = await call<{ items: DfsMapsItem[] | null }>("POST", "/serp/google/maps/live/advanced", [
        mapsTask({ keyword: query, lat, lng, zoom: 12, depth: 10 }),
      ]);
      return { items: itemsOf(json.tasks[0]), costUsd: json.cost ?? 0 };
    },
    async rankAt(q: RankQuery) {
      const json = await call<{ items: DfsMapsItem[] | null }>("POST", "/serp/google/maps/live/advanced", [
        mapsTask({ ...q, depth: 20 }),
      ]);
      const t = json.tasks[0];
      if (t && t.status_code !== 20000) throw new Error(`DataForSEO görev ${t.status_code}: ${t.status_message}`);
      return { items: itemsOf(t), costUsd: json.cost ?? 0 };
    },
    async postRankTasks(qs) {
      const ids: string[] = [];
      let cost = 0;
      for (let i = 0; i < qs.length; i += 100) {
        const chunk = qs.slice(i, i + 100).map((q) => mapsTask({ ...q, depth: 20 }));
        const json = await call<unknown>("POST", "/serp/google/maps/task_post", chunk);
        cost += json.cost ?? 0;
        for (const t of json.tasks) {
          if (t.status_code !== 20100) throw new Error(`DataForSEO görev açılamadı ${t.status_code}: ${t.status_message}`);
          ids.push(t.id);
        }
      }
      return { taskIds: ids, costUsd: cost };
    },
    async getRankTask(taskId) {
      const res = await fetch(`${BASE}/serp/google/maps/task_get/advanced/${encodeURIComponent(taskId)}`, {
        headers: { Authorization: auth },
        signal: AbortSignal.timeout(60_000),
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`DataForSEO HTTP ${res.status}`);
      const json = (await res.json()) as DfsResponse<{ items: DfsMapsItem[] | null }>;
      const t = json.tasks?.[0];
      if (!t || t.status_code === 40601 || t.status_code === 40602) return { ready: false, items: [] };
      if (t.status_code !== 20000) throw new Error(`DataForSEO görev ${t.status_code}: ${t.status_message}`);
      return { ready: true, items: itemsOf(t) };
    },
    async postReviewsTask(target) {
      const body: Record<string, unknown> = {
        location_coordinate: `${target.lat.toFixed(6)},${target.lng.toFixed(6)},14z`,
        language_code: LANG,
        depth: 20,
        sort_by: "newest",
      };
      if (target.cid && /^\d+$/.test(target.cid)) body.cid = target.cid;
      else if (target.place_id) body.place_id = target.place_id;
      else body.keyword = target.title;
      const json = await call<unknown>("POST", "/business_data/google/reviews/task_post", [body]);
      const t = json.tasks[0];
      if (!t || t.status_code !== 20100) throw new Error(`Yorum görevi açılamadı: ${t?.status_message}`);
      return { taskId: t.id, costUsd: json.cost ?? 0 };
    },
    async getReviewsTask(taskId) {
      const res = await fetch(`${BASE}/business_data/google/reviews/task_get/${encodeURIComponent(taskId)}`, {
        headers: { Authorization: auth },
        signal: AbortSignal.timeout(60_000),
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`DataForSEO HTTP ${res.status}`);
      const json = (await res.json()) as DfsResponse<{ items: DfsReviewItem[] | null }>;
      const t = json.tasks?.[0];
      if (!t || t.status_code === 40601 || t.status_code === 40602) return { ready: false, items: [] };
      if (t.status_code !== 20000) throw new Error(`Yorum görevi ${t.status_code}: ${t.status_message}`);
      const items = (t.result?.[0]?.items ?? [])
        .map(mapReviewItem)
        .filter((x): x is RawReview => x !== null && x.rating > 0);
      return { ready: true, items };
    },
  };
}
