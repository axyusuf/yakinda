import { getDb } from "./db";
import { escapeHtml, mailLayout, sendMail } from "./mail";

export async function sendReportMail(scanId: string, email: string) {
  const scan = await getDb().get("scans", scanId);
  if (!scan) return;
  const url = `${process.env.APP_URL || "http://localhost:3900"}/rapor/${scan.id}`;
  const html = mailLayout(
    `"${scan.keyword}" araması için harita raporun hazır`,
    `<p><b>${escapeHtml(scan.target.title)}</b> için ${scan.grid_size}×${scan.grid_size} noktada tarama tamamlandı.</p>
<ul>
<li>Ortalama sıra: <b>${scan.avg_rank ?? "-"}</b></li>
<li>İlk 3 oranı: <b>%${scan.top3_pct ?? 0}</b></li>
<li>Görünürlük: <b>%${scan.found_pct ?? 0}</b></li>
</ul>
<p><a href="${url}" style="display:inline-block;background:#0E9F6E;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Raporu aç</a></p>`,
  );
  await sendMail(email, `Harita raporun: ${scan.target.title}`, html);
}
