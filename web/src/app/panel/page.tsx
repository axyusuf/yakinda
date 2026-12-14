import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { limitsFor } from "@/lib/plans";
import { getDict } from "@/lib/i18n/server";
import { Badge, buttonClass, Card } from "@/components/ui";

export default async function PanelHome() {
  const [u, d] = await Promise.all([requireUser(), getDict()]);
  const db = getDb();
  const locations = await db.list("locations", { user_id: u.id }, { order: "created_at" });
  const rows = await Promise.all(
    locations.map(async (l) => ({
      l,
      latest: (await db.list("scans", { location_id: l.id, status: "done" }, { order: "finished_at", desc: true, limit: 1 }))[0],
      drafts: await db.count("reviews", { location_id: l.id, status: "draft" }),
    })),
  );
  const canAdd = locations.length < limitsFor(u).locations;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">{d.panel.title}</h1>
        {canAdd && (
          <Link href="/panel/yeni" className={buttonClass("primary")}>
            + {d.panel.add}
          </Link>
        )}
      </div>
      {rows.length === 0 ? (
        <Card className="py-12 text-center">
          <p className="mx-auto max-w-md text-muted">{d.panel.empty}</p>
          {canAdd && (
            <Link href="/panel/yeni" className={`${buttonClass("primary", "lg")} mt-6`}>
              + {d.panel.add}
            </Link>
          )}
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map(({ l, latest, drafts }) => (
            <Link key={l.id} href={`/panel/konum/${l.id}`} className="block">
              <Card className="h-full transition-shadow hover:shadow-md">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate text-lg font-semibold">{l.name}</h2>
                    <p className="truncate text-sm text-muted">{[l.category, l.city].filter(Boolean).join(" · ")}</p>
                  </div>
                  {drafts > 0 && <Badge tone="amber">{`${drafts} ${d.panel.reviewStatus.draft}`}</Badge>}
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-canvas p-2">
                    <div className="text-[11px] uppercase text-muted">{d.common.avgRank}</div>
                    <div className="text-xl font-bold tabular-nums">{latest?.avg_rank ?? "—"}</div>
                  </div>
                  <div className="rounded-lg bg-canvas p-2">
                    <div className="text-[11px] uppercase text-muted">{d.common.top3Pct}</div>
                    <div className="text-xl font-bold tabular-nums">{latest ? d.pct(latest.top3_pct) : "—"}</div>
                  </div>
                  <div className="rounded-lg bg-canvas p-2">
                    <div className="text-[11px] uppercase text-muted">{d.common.rating}</div>
                    <div className="text-xl font-bold tabular-nums">{l.listing.rating ?? "—"}</div>
                  </div>
                </div>
                <p className="mt-3 text-xs text-muted">
                  {d.panel.lastScan}: {latest ? `"${latest.keyword}" · ${new Date(latest.finished_at ?? latest.created_at).toLocaleDateString("tr-TR")}` : d.panel.never}
                </p>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
