import { after } from "next/server";
import { countEvents, hashKey, rateLimit } from "@/lib/budget";
import { body, clientIp, handler, HttpError, json } from "@/lib/http";
import { publicScanSchema } from "@/lib/schemas";
import { createScan, runLiveScan } from "@/lib/scan-service";
import { verifyTurnstile } from "@/lib/turnstile";
import { sendReportMail } from "@/lib/report-mail";

/** Herkese açık ücretsiz tarama: 5×5, anlık. Turnstile + IP limiti + global günlük tavan. */
export const POST = handler(async (req) => {
  const b = await body(req, publicScanSchema);
  const ip = clientIp(req);
  if (!(await verifyTurnstile(b.turnstileToken, ip))) throw new HttpError(403, "Robot doğrulaması başarısız");
  const cap = Number(process.env.FREE_SCAN_DAILY_CAP) || 50;
  if ((await countEvents("free_scan")) >= cap) throw new HttpError(503, "Bugünkü ücretsiz tarama kapasitesi doldu. Yarın tekrar deneyin.");
  const ipHash = hashKey(ip);
  await rateLimit("free_scan", ipHash, Number(process.env.FREE_SCAN_PER_IP_DAILY) || 3);
  const email = b.email ? b.email : null;
  const scan = await createScan({
    userId: null,
    locationId: null,
    target: b.listing,
    keyword: b.keyword,
    size: 5,
    radiusKm: 2,
    mode: "live",
    isPublic: true,
    leadEmail: email,
    ipHash,
  });
  after(async () => {
    const done = await runLiveScan(scan.id);
    if (done?.status === "done" && email) await sendReportMail(done.id, email);
  });
  return json({ id: scan.id }, 202);
});
