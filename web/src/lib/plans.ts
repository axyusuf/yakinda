import type { Plan, User } from "./types";

export interface PlanLimits {
  locations: number;
  keywordsPerLocation: number;
  maxGrid: number;
  manualScansPerMonth: number;
  priceTry: number;
}

export const PLAN_LIMITS: Record<Plan, PlanLimits> = {
  free: { locations: 0, keywordsPerLocation: 0, maxGrid: 5, manualScansPerMonth: 0, priceTry: 0 },
  esnaf: { locations: 1, keywordsPerLocation: 5, maxGrid: 7, manualScansPerMonth: 10, priceTry: 349 },
  pro: { locations: 1, keywordsPerLocation: 15, maxGrid: 9, manualScansPerMonth: 30, priceTry: 749 },
  ajans: { locations: 10, keywordsPerLocation: 15, maxGrid: 9, manualScansPerMonth: 150, priceTry: 2499 },
};

/** Deneme süresi dolmuş "esnaf" kullanıcı → free (salt okunur). Ücretli plan yönetici tarafından atanır. */
export function effectivePlan(u: Pick<User, "plan" | "trial_ends_at">, now = new Date()): Plan {
  if (u.trial_ends_at && new Date(u.trial_ends_at) < now && u.plan === "esnaf") return "free";
  return u.plan;
}

export function limitsFor(u: Pick<User, "plan" | "trial_ends_at">, now = new Date()): PlanLimits {
  return PLAN_LIMITS[effectivePlan(u, now)];
}

export function trialDaysLeft(trialEndsAt: string | null, now = new Date()): number {
  if (!trialEndsAt) return 0;
  return Math.max(0, Math.ceil((new Date(trialEndsAt).getTime() - now.getTime()) / 864e5));
}

/**
 * Yöneticinin plan ataması. Deneme uzatma → esnaf + yeni bitiş tarihi.
 * Elle plan atama (ödeme alındı / free'ye çekildi) → deneme tarihi silinir; yoksa ücretli esnaf deneme bitince free'ye düşerdi.
 */
export function adminPlanPatch(
  input: { plan?: Plan; extendTrialDays?: number },
  now = new Date(),
): { plan?: Plan; trial_ends_at?: string | null } {
  if (input.extendTrialDays) return { plan: "esnaf", trial_ends_at: new Date(now.getTime() + input.extendTrialDays * 864e5).toISOString() };
  if (input.plan) return { plan: input.plan, trial_ends_at: null };
  return {};
}

export function isTrial(u: Pick<User, "plan" | "trial_ends_at">, now = new Date()) {
  return Boolean(u.trial_ends_at && new Date(u.trial_ends_at) >= now && u.plan === "esnaf");
}
