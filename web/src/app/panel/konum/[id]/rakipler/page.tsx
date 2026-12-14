import { pageLocation } from "@/lib/page-data";
import { getDb } from "@/lib/db";
import { competitorInsights } from "@/lib/competitors";
import { getDict } from "@/lib/i18n/server";
import { Badge, Card } from "@/components/ui";
import { Stars } from "@/components/business-picker";

export default async function RakiplerPage({ params }: PageProps<"/panel/konum/[id]/rakipler">) {
  const { id } = await params;
  const [{ loc }, d] = await Promise.all([pageLocation(id), getDict()]);
  const scans = await getDb().list("scans", { location_id: loc.id, status: "done" });
  const { rows, ownDelta, latest } = competitorInsights(scans);
  const en = d.locale === "en";
  const total = latest ? latest.grid_size * latest.grid_size : 0;
  const alerts = rows.filter((r) => r.reviewDelta !== null && r.reviewDelta > (ownDelta ?? 0) && r.reviewDelta >= 3);

  if (rows.length === 0 || !latest) return <Card className="text-center text-muted">{d.panel.competitorsEmpty}</Card>;
  return (
    <div className="space-y-5">
      {alerts.map((a) => (
        <div key={a.cid} className="rounded-xl border border-amber/40 bg-amber/10 px-4 py-3 text-sm">
          ⚠️{" "}
          {en
            ? `${a.title} gained ${a.reviewDelta} reviews in the last 30 days, you gained ${ownDelta ?? 0}.`
            : `${a.title} son 30 günde ${a.reviewDelta} yorum aldı, sen ${ownDelta ?? 0}.`}
        </div>
      ))}
      <Card>
        <h2 className="font-semibold">{d.report.compTitle}</h2>
        <p className="text-sm text-muted">
          {d.report.compSub} · &ldquo;{latest.keyword}&rdquo; · {latest.grid_size}×{latest.grid_size}
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-muted">
                <th className="pb-2 font-medium" />
                <th className="pb-2 text-right font-medium">{d.common.rating}</th>
                <th className="pb-2 text-right font-medium">{d.report.top3Count}</th>
                <th className="pb-2 text-right font-medium">{d.common.avgRank}</th>
                <th className="pb-2 text-right font-medium">{en ? "Reviews / 30d" : "Yorum / 30 gün"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              <tr className="bg-brand-soft/60">
                <td className="py-2.5 pr-2 font-semibold">
                  {loc.name} <Badge tone="green">{d.report.you}</Badge>
                </td>
                <td className="py-2.5 text-right">
                  <Stars rating={loc.listing.rating} reviews={loc.listing.reviews} />
                </td>
                <td className="py-2.5 text-right font-semibold tabular-nums">
                  {Math.round(((latest.top3_pct ?? 0) / 100) * total)}/{total}
                </td>
                <td className="py-2.5 text-right font-semibold tabular-nums">{latest.avg_rank ?? "—"}</td>
                <td className="py-2.5 text-right tabular-nums">{ownDelta === null ? "—" : `+${ownDelta}`}</td>
              </tr>
              {rows.map((c) => (
                <tr key={c.cid}>
                  <td className="py-2.5 pr-2">{c.title}</td>
                  <td className="py-2.5 text-right">
                    <Stars rating={c.rating} reviews={c.reviews} />
                  </td>
                  <td className="py-2.5 text-right tabular-nums">
                    {c.top3}/{total}
                  </td>
                  <td className="py-2.5 text-right tabular-nums">{c.avg_rank}</td>
                  <td className="py-2.5 text-right tabular-nums">{c.reviewDelta === null ? "—" : `+${c.reviewDelta}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
