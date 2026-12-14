import { pageLocation } from "@/lib/page-data";
import { monthlyReport } from "@/lib/monthly-report";
import { thisMonth } from "@/lib/budget";
import { getDict } from "@/lib/i18n/server";
import { scanPoints } from "@/lib/scan-service";
import { Card, Stat } from "@/components/ui";
import { GridMatrix, Legend } from "@/components/grid-matrix";
import { PrintButton } from "@/components/print-button";

function delta(n: number | null, invert = false, suffix = "") {
  if (n === null) return <span className="text-muted">—</span>;
  const good = invert ? n < 0 : n > 0;
  const cls = n === 0 ? "text-muted" : good ? "text-brand-dark" : "text-danger";
  return (
    <span className={`font-semibold ${cls}`}>
      {n > 0 ? "+" : ""}
      {n}
      {suffix}
    </span>
  );
}

export default async function RaporPage({ params }: PageProps<"/panel/konum/[id]/rapor">) {
  const { id } = await params;
  const [{ loc }, d] = await Promise.all([pageLocation(id), getDict()]);
  const month = thisMonth();
  const r = await monthlyReport(loc, month);
  const en = d.locale === "en";
  const monthLabel = new Date(`${month}-15`).toLocaleDateString(en ? "en-GB" : "tr-TR", { month: "long", year: "numeric" });
  const grids = await Promise.all(
    r.perKeyword.filter((k) => k.last).map(async (k) => ({ k, points: await scanPoints(k.last!.id) })),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold capitalize">
            {d.panel.reportTitle} · {monthLabel}
          </h2>
          <p className="text-sm text-muted">{d.panel.reportSub}</p>
        </div>
        <PrintButton label={d.common.print} />
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label={d.report.profileTitle} value={`${r.profileScore}/100`} />
        <Stat label={en ? "New reviews" : "Yeni yorum"} value={r.reviews.total} help={`${r.reviews.answered} ${en ? "answered" : "cevaplandı"}`} />
        <Stat label={en ? "Posts published" : "Yayınlanan gönderi"} value={`${r.posts.published}/${r.posts.total || 4}`} />
        <Stat label={d.panel.tabs.checklist} value={`${r.checklist.done}/${r.checklist.total}`} />
      </div>

      <Card>
        <h3 className="font-semibold">{en ? "Rankings this month" : "Bu ay sıralamalar"}</h3>
        <table className="mt-3 w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-muted">
              <th className="pb-2 font-medium">{d.common.keyword}</th>
              <th className="pb-2 text-right font-medium">{d.common.avgRank}</th>
              <th className="pb-2 text-right font-medium">{en ? "Change" : "Değişim"}</th>
              <th className="pb-2 text-right font-medium">{d.common.top3Pct}</th>
              <th className="pb-2 text-right font-medium">{en ? "Change" : "Değişim"}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {r.perKeyword.map((k) => (
              <tr key={k.keyword}>
                <td className="py-2">{k.keyword}</td>
                <td className="py-2 text-right tabular-nums">{k.last?.avg_rank ?? "—"}</td>
                <td className="py-2 text-right tabular-nums">{delta(k.rankDelta, true)}</td>
                <td className="py-2 text-right tabular-nums">{k.last ? d.pct(k.last.top3_pct) : "—"}</td>
                <td className="py-2 text-right tabular-nums">{delta(k.top3Delta, false, en ? " pts" : " puan")}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-muted">
          {en ? "Lower average rank is better." : "Ortalama sırada düşüş iyileşmedir (1 = en üst)."}
        </p>
      </Card>

      {grids.length > 0 && (
        <Card>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <h3 className="font-semibold">{d.report.gridTitle}</h3>
            <Legend labels={d.report.legend} />
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            {grids.map(({ k, points }) => (
              <div key={k.keyword}>
                <div className="mb-2 text-sm font-medium">&ldquo;{k.keyword}&rdquo;</div>
                <GridMatrix
                  size={k.last!.grid_size}
                  ranks={points.map((p) => p.rank)}
                  cell={k.last!.grid_size >= 9 ? 24 : 28}
                  centerIdx={Math.floor((k.last!.grid_size * k.last!.grid_size) / 2)}
                />
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
