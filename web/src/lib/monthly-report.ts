import { getDb } from "./db";
import { checklistKeys, profileScore } from "./profile-score";
import type { Location, Scan } from "./types";

export interface KeywordMonth {
  keyword: string;
  first: Scan | null; // ay başındaki referans (önceki ayın son taraması veya ayın ilki)
  last: Scan | null;
  rankDelta: number | null; // negatif = iyileşme (sıra küçüldü)
  top3Delta: number | null;
}

export async function monthlyReport(loc: Location, month: string) {
  const db = getDb();
  const [keywords, scans, reviews, posts] = await Promise.all([
    db.list("keywords", { location_id: loc.id }, { order: "created_at" }),
    db.list("scans", { location_id: loc.id, status: "done" }, { order: "finished_at" }),
    db.list("reviews", { location_id: loc.id }),
    db.list("posts", { location_id: loc.id, month }),
  ]);
  const at = (s: Scan) => (s.finished_at ?? s.created_at).slice(0, 7);
  const perKeyword: KeywordMonth[] = keywords.map((k) => {
    const ks = scans.filter((s) => s.keyword === k.text);
    const inMonth = ks.filter((s) => at(s) === month);
    const before = ks.filter((s) => at(s) < month);
    const last = inMonth[inMonth.length - 1] ?? null;
    const first = before[before.length - 1] ?? inMonth[0] ?? null;
    const comparable = first && last && first.id !== last.id;
    return {
      keyword: k.text,
      first,
      last,
      rankDelta: comparable ? Math.round(((last.avg_rank ?? 21) - (first.avg_rank ?? 21)) * 10) / 10 : null,
      top3Delta: comparable ? (last.top3_pct ?? 0) - (first.top3_pct ?? 0) : null,
    };
  });
  const monthReviews = reviews.filter((r) => (r.published_at ?? r.created_at).slice(0, 7) === month);
  const keys = checklistKeys(loc.listing);
  return {
    perKeyword,
    reviews: {
      total: monthReviews.length,
      answered: monthReviews.filter((r) => r.status === "published").length,
      avgRating: monthReviews.length ? Math.round((monthReviews.reduce((s, r) => s + r.rating, 0) / monthReviews.length) * 10) / 10 : null,
    },
    posts: { total: posts.length, published: posts.filter((p) => p.status === "published").length },
    checklist: { done: keys.filter((k) => loc.checklist?.[k]).length, total: keys.length },
    profileScore: profileScore(loc.listing).score,
  };
}
