// Görüntüleme yardımcıları (web ile aynı kurallar: bulunamayan nokta 21, renk bantları).

export type Band = "top3" | "mid" | "low" | "none";

export const BAND_COLORS: Record<Band, string> = {
  top3: "#0E9F6E",
  mid: "#E3A008",
  low: "#E8590C",
  none: "#C81E1E",
};

export const BAND_LABELS: Record<Band, string> = {
  top3: "1–3",
  mid: "4–10",
  low: "11–20",
  none: "20+ / yok",
};

export function rankBand(rank: number | null | undefined): Band {
  if (rank == null || rank > 20) return "none";
  if (rank <= 3) return "top3";
  if (rank <= 10) return "mid";
  return "low";
}

export function rankLabel(rank: number | null | undefined): string {
  return rank == null || rank > 20 ? "20+" : String(rank);
}

export function pct(n: number | null | undefined): string {
  return `%${n ?? 0}`;
}

export function shortDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("tr-TR", { day: "numeric", month: "short" });
}

export function dateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export function stars(rating: number): string {
  const r = Math.max(0, Math.min(5, Math.round(rating)));
  return "★".repeat(r) + "☆".repeat(5 - r);
}

/** "2026-12" → "Aralık 2026" */
export function monthLabel(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("tr-TR", { month: "long", year: "numeric", timeZone: "UTC" });
}

export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function currentMonth(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function trialDaysLeft(trialEndsAt: string | null, now = new Date()): number {
  if (!trialEndsAt) return 0;
  return Math.max(0, Math.ceil((new Date(trialEndsAt).getTime() - now.getTime()) / 864e5));
}

/** İlk ve son tarama arasındaki ortalama sıra değişimi. Düşük sıra = daha iyi. 2 taramadan azsa null. */
export function trendSummary(points: { avg_rank: number }[]): { text: string; better: boolean; worse: boolean } | null {
  if (points.length < 2) return null;
  const first = points[0].avg_rank;
  const last = points[points.length - 1].avg_rank;
  const diff = Math.round((last - first) * 10) / 10;
  if (diff === 0) return { text: `Ortalama sıra değişmedi (Ø${last}).`, better: false, worse: false };
  if (diff < 0) return { text: `Ortalama sıra Ø${first} → Ø${last}: ${Math.abs(diff)} basamak yükseldin.`, better: true, worse: false };
  return { text: `Ortalama sıra Ø${first} → Ø${last}: ${diff} basamak geriledin.`, better: false, worse: true };
}

export const POST_KIND: Record<string, string> = { teklif: "Teklif", guncelleme: "Güncelleme", etkinlik: "Etkinlik" };

export const REVIEW_STATUS: Record<string, string> = {
  new: "Yeni",
  draft: "Taslak",
  approved: "Onaylandı",
  published: "Yayınlandı",
  skipped: "Atlandı",
};
