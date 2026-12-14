import { z } from "zod";
import { getDb } from "@/lib/db";
import { hashKey, rateLimit } from "@/lib/budget";
import { body, clientIp, handler, HttpError, json } from "@/lib/http";
import { emailSchema } from "@/lib/schemas";
import { sendReportMail } from "@/lib/report-mail";

/** Ücretsiz rapor sayfasından e-posta bırakma (lead). */
export const POST = handler(async (req, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const { email } = await body(req, z.object({ email: emailSchema }));
  await rateLimit("free_scan", `lead:${hashKey(clientIp(req))}`, 5);
  const db = getDb();
  const scan = await db.get("scans", id);
  if (!scan || !scan.is_public) throw new HttpError(404, "Tarama bulunamadı");
  if (scan.status !== "done") throw new HttpError(409, "Tarama henüz bitmedi");
  await db.update("scans", id, { lead_email: email });
  await sendReportMail(id, email);
  return json({ ok: true });
});
