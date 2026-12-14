import type { CompetitorStat, Scan } from "./types";

export interface CompetitorRow extends CompetitorStat {
  reviewDelta: number | null; // son ~30 günde kazandığı yorum
}

/**
 * Son taramadaki rakipler + yorum hızı. Yorum hızı = son tarama yorum sayısı − 30 gün içindeki en eski tarama yorum sayısı.
 * scans: aynı konumun bitmiş taramaları (herhangi sırada).
 */
export function competitorInsights(scans: Pick<Scan, "status" | "finished_at" | "created_at" | "competitors" | "target" | "keyword" | "grid_size" | "avg_rank" | "top3_pct">[], now = new Date()) {
  const done = scans
    .filter((s) => s.status === "done")
    .sort((a, b) => (a.finished_at ?? a.created_at).localeCompare(b.finished_at ?? b.created_at));
  if (done.length === 0) return { rows: [] as CompetitorRow[], ownDelta: null as number | null, latest: null };
  const latest = done[done.length - 1];
  const since = now.getTime() - 31 * 864e5;
  const window = done.filter((s) => new Date(s.finished_at ?? s.created_at).getTime() >= since);
  const earliestFor = (cid: string) => {
    for (const s of window) {
      const c = s.competitors.find((x) => x.cid === cid);
      if (c && c.reviews !== null) return c.reviews;
    }
    return null;
  };
  const rows = latest.competitors.map((c) => {
    const first = earliestFor(c.cid);
    return { ...c, reviewDelta: first !== null && c.reviews !== null && window.length > 1 ? c.reviews - first : null };
  });
  const ownFirst = window[0]?.target.reviews ?? null;
  const ownLast = latest.target.reviews ?? null;
  const ownDelta = window.length > 1 && ownFirst !== null && ownLast !== null ? ownLast - ownFirst : null;
  return { rows, ownDelta, latest };
}
