import { z } from "zod";
import { getDb } from "@/lib/db";
import { isAdmin, publicUser } from "@/lib/auth-core";
import { authed, body, handler, HttpError, json } from "@/lib/http";
import { adminPlanPatch } from "@/lib/plans";

/** Ödeme entegrasyonu gelene kadar plan yönetici tarafından elle atanır. */
export const PATCH = handler(async (req, ctx: { params: Promise<{ id: string }> }) => {
  const u = await authed(req);
  if (!isAdmin(u)) throw new HttpError(403, "Yetkisiz");
  const { plan, extendTrialDays } = await body(
    req,
    z.object({ plan: z.enum(["free", "esnaf", "pro", "ajans"]).optional(), extendTrialDays: z.number().int().min(1).max(60).optional() }),
  );
  const db = getDb();
  const target = await db.get("users", (await ctx.params).id);
  if (!target) throw new HttpError(404, "Kullanıcı bulunamadı");
  const updated = await db.update("users", target.id, adminPlanPatch({ plan, extendTrialDays }));
  return json({ user: updated ? publicUser(updated) : null });
});
