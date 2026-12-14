import { createHash } from "node:crypto";
import { getDb } from "./db";
import type { EventRow, UsageRow } from "./types";

export class BudgetError extends Error {
  constructor(message = "Aylık API bütçe tavanına ulaşıldı") {
    super(message);
    this.name = "BudgetError";
  }
}

export class LimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LimitError";
  }
}

export function today(d = new Date()) {
  return d.toISOString().slice(0, 10);
}
export function thisMonth(d = new Date()) {
  return d.toISOString().slice(0, 7);
}

export function maxMonthlyUsd() {
  const n = Number(process.env.MAX_MONTHLY_API_USD);
  return Number.isFinite(n) && n > 0 ? n : 20;
}

export async function monthSpend(month = thisMonth()): Promise<number> {
  const rows = await getDb().list("usage", { month });
  return Math.round(rows.reduce((s, r) => s + (r.cost_usd || 0), 0) * 10000) / 10000;
}

/** Ücretli çağrıdan ÖNCE: tahmini maliyet tavanı aşıyorsa reddet. */
export async function assertBudget(estimatedUsd: number) {
  const spent = await monthSpend();
  if (spent + estimatedUsd > maxMonthlyUsd()) throw new BudgetError();
}

export async function recordUsage(kind: UsageRow["kind"], calls: number, costUsd: number, userId: string | null) {
  if (calls <= 0 && costUsd <= 0) return;
  const now = new Date();
  await getDb().insert("usage", {
    month: thisMonth(now),
    day: today(now),
    user_id: userId,
    kind,
    calls,
    cost_usd: Math.round(costUsd * 1e6) / 1e6,
  });
}

export function hashKey(s: string) {
  return createHash("sha256")
    .update(`${process.env.SESSION_SECRET || "dev"}|${s}`)
    .digest("hex")
    .slice(0, 32);
}

export async function countEvents(kind: EventRow["kind"], key?: string, day = today()) {
  return getDb().count("events", { kind, day, ...(key ? { key } : {}) });
}

export async function addEvent(kind: EventRow["kind"], key: string) {
  await getDb().insert("events", { kind, key, day: today() });
}

/** Sabit pencere hız sınırı: aynı gün aynı anahtar için en fazla `max` olay. */
export async function rateLimit(kind: EventRow["kind"], key: string, max: number) {
  const n = await countEvents(kind, key);
  if (n >= max) throw new LimitError("Günlük deneme sınırına ulaştınız. Yarın tekrar deneyin.");
  await addEvent(kind, key);
}

/** Tahmini maliyetler (DataForSEO resmi fiyatları; Faz 1 ölçümüyle güncellenir). */
export const COST = {
  liveSerp: 0.002,
  taskSerp: 0.0006,
  reviewsTask: 0.00075 * 2, // ~20 yorum
};
