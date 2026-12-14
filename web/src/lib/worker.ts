import { getDb } from "./db";
import { BudgetError, countEvents, addEvent, monthSpend, maxMonthlyUsd } from "./budget";
import { scheduleDueReviewSyncs, scheduleDueScans } from "./location-service";
import { pollScan, postStandardScan, runLiveScan } from "./scan-service";
import { sendMail, mailLayout } from "./mail";

/**
 * Tek "tik": Supabase pg_cron → pg_net her 5 dakikada /api/worker'ı çağırır.
 * Kısa sürede biten küçük partiler işlenir (serverless süre sınırı).
 */
export async function workerTick(now = new Date()) {
  const db = getDb();
  const summary = { scheduled: 0, polled: 0, finished: 0, resumed: 0, reviewSyncs: 0, budgetStop: false, errors: [] as string[] };

  try {
    summary.scheduled = await scheduleDueScans(now);
  } catch (e) {
    if (e instanceof BudgetError) summary.budgetStop = true;
    else summary.errors.push(`schedule: ${(e as Error).message}`);
  }

  // Takılı kalanlar: after() bir sebeple çalışmadıysa canlı taramayı burada bitir.
  const queued = await db.list("scans", { status: "queued" }, { order: "created_at", limit: 10 });
  for (const s of queued) {
    if (now.getTime() - new Date(s.created_at).getTime() < 2 * 60e3) continue;
    try {
      if (s.mode === "live") await runLiveScan(s.id);
      else await postStandardScan(s.id);
      summary.resumed++;
    } catch (e) {
      if (e instanceof BudgetError) summary.budgetStop = true;
      else summary.errors.push(`resume ${s.id}: ${(e as Error).message}`);
    }
  }

  const pending = await db.list("scans", { status: "pending" }, { order: "created_at", limit: 25 });
  for (const s of pending) {
    try {
      const r = await pollScan(s.id);
      summary.polled++;
      if (r?.status === "done") summary.finished++;
    } catch (e) {
      summary.errors.push(`poll ${s.id}: ${(e as Error).message}`);
    }
  }

  if (!summary.budgetStop) {
    try {
      summary.reviewSyncs = await scheduleDueReviewSyncs(now);
    } catch (e) {
      if (e instanceof BudgetError) summary.budgetStop = true;
      else summary.errors.push(`reviews: ${(e as Error).message}`);
    }
  }

  if (summary.budgetStop) await alertBudgetOnce();
  return summary;
}

async function alertBudgetOnce() {
  if ((await countEvents("budget_alert", "global")) > 0) return;
  await addEvent("budget_alert", "global");
  const admins = (process.env.ADMIN_EMAILS || "").split(",").map((s) => s.trim()).filter(Boolean);
  const spent = await monthSpend();
  for (const a of admins) {
    await sendMail(
      a,
      "Yakında: aylık API bütçe tavanına ulaşıldı",
      mailLayout(
        "Bütçe tavanı",
        `<p>Bu ay harcanan: <b>$${spent.toFixed(2)}</b> / tavan $${maxMonthlyUsd()}. Otomatik taramalar durdu. MAX_MONTHLY_API_USD değerini yükseltin veya ay başını bekleyin.</p>`,
      ),
    );
  }
}
