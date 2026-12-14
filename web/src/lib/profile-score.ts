import type { Listing } from "./types";

export interface ScoreItem {
  key: string;
  ok: boolean;
  points: number;
  max: number;
}

/** İşletme Profili tamlık skoru (0–100). Anahtarlar i18n sözlüğünde "score.<key>" olarak yazılır. */
export function profileScore(l: Listing): { score: number; items: ScoreItem[] } {
  const items: ScoreItem[] = [];
  const add = (key: string, max: number, points: number) => items.push({ key, max, points, ok: points >= max });

  add("claimed", 10, l.is_claimed ? 10 : 0);
  add("category", 10, l.category ? 10 : 0);
  add("phone", 10, l.phone ? 10 : 0);
  add("website", 10, l.website ? 10 : 0);
  add("hours", 10, l.has_hours ? 10 : 0);
  const photos = l.photos ?? 0;
  add("photos", 15, photos >= 10 ? 15 : photos >= 1 ? 7 : 0);
  const rating = l.rating ?? 0;
  add("rating", 15, rating >= 4.5 ? 15 : rating >= 4.0 ? 8 : rating > 0 ? 3 : 0);
  const reviews = l.reviews ?? 0;
  add("reviews", 15, reviews >= 50 ? 15 : reviews >= 10 ? 8 : reviews > 0 ? 3 : 0);
  add("description", 5, l.snippet ? 5 : 0);

  const score = items.reduce((s, i) => s + i.points, 0);
  return { score, items };
}

/** Panelde "iyileştirme listesi": skordan eksikler + her işletmeye uyan alışkanlıklar. */
export const HABIT_KEYS = ["weeklyPost", "reply48h", "weeklyPhoto", "services", "askReviews", "qa"] as const;

export function checklistKeys(l: Listing): string[] {
  const missing = profileScore(l)
    .items.filter((i) => !i.ok)
    .map((i) => `score.${i.key}`);
  return [...missing, ...HABIT_KEYS.map((k) => `habit.${k}`)];
}
