"use client";

import { useEffect, useState } from "react";
import { useDict } from "@/lib/i18n/client";
import type { Keyword, Scan } from "@/lib/types";
import type { ScanView } from "@/lib/views";
import { api } from "@/components/business-picker";
import { GridMap } from "@/components/grid-map";
import { Legend } from "@/components/grid-matrix";
import { TrendChart, type TrendPoint } from "@/components/trend-chart";
import { Badge, Button, Card, cx, ErrorText, Input, Spinner, Stat } from "@/components/ui";

interface KwRow {
  keyword: Keyword;
  latest: Scan | null;
  running: Scan | null;
  trend: TrendPoint[];
}
interface Overview {
  keywords: KwRow[];
}

export function RankingView({ locationId, overview: initial, maxKeywords }: { locationId: string; overview: Overview; maxKeywords: number }) {
  const d = useDict();
  const [overview, setOverview] = useState(initial);
  const [selected, setSelected] = useState<string | null>(initial.keywords[0]?.keyword.text ?? null);
  const [loadedView, setView] = useState<ScanView | null>(null);
  const [draft, setDraft] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const row = overview.keywords.find((k) => k.keyword.text === selected) ?? null;
  const anyRunning = overview.keywords.some((k) => k.running);
  const latestId = row?.latest?.id ?? null;
  // Seçili kelimenin son taramasına ait değilse eski haritayı gösterme.
  const view = loadedView && loadedView.scan.id === latestId ? loadedView : null;

  async function refresh() {
    const r = await api<Overview>(`/api/locations/${locationId}`);
    setOverview({ keywords: r.keywords });
  }

  useEffect(() => {
    if (!anyRunning) return;
    const t = setInterval(() => refresh().catch(() => undefined), 3000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anyRunning]);

  useEffect(() => {
    let alive = true;
    if (!latestId) return;
    api<ScanView>(`/api/scans/${latestId}`)
      .then((v) => alive && setView(v))
      .catch(() => alive && setView(null));
    return () => {
      alive = false;
    };
  }, [latestId]);

  async function act(fn: () => Promise<unknown>) {
    setErr("");
    setBusy(true);
    try {
      await fn();
      await refresh();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
      <div className="space-y-3">
        <Card className="p-2">
          <ul>
            {overview.keywords.map((k) => (
              <li key={k.keyword.id}>
                <button
                  type="button"
                  onClick={() => setSelected(k.keyword.text)}
                  className={cx(
                    "flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-sm",
                    selected === k.keyword.text ? "bg-brand-soft" : "hover:bg-canvas",
                  )}
                >
                  <span className="truncate font-medium">{k.keyword.text}</span>
                  {k.running ? (
                    <Spinner className="text-brand" />
                  ) : k.latest ? (
                    <span className="shrink-0 text-xs tabular-nums text-muted">
                      Ø {k.latest.avg_rank} · {d.pct(k.latest.top3_pct)}
                    </span>
                  ) : (
                    <Badge>{d.panel.never}</Badge>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </Card>
        {overview.keywords.length < maxKeywords && (
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const text = draft.trim();
              if (text.length < 2) return;
              act(async () => {
                await api(`/api/locations/${locationId}/keywords`, { method: "POST", body: JSON.stringify({ text }) });
                setDraft("");
                setSelected(text);
              });
            }}
          >
            <Input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={d.panel.addKeyword} aria-label={d.panel.addKeyword} />
            <Button type="submit" variant="secondary" disabled={busy}>
              +
            </Button>
          </form>
        )}
        <p className="text-xs text-muted">
          {overview.keywords.length}/{maxKeywords} · {d.panel.weekly}
        </p>
      </div>

      <div className="space-y-5">
        <ErrorText>{err}</ErrorText>
        {row ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">&ldquo;{row.keyword.text}&rdquo;</h2>
                <p className="text-xs text-muted">
                  {d.panel.lastScan}:{" "}
                  {row.latest ? new Date(row.latest.finished_at ?? row.latest.created_at).toLocaleString(d.locale === "en" ? "en-GB" : "tr-TR") : d.panel.never}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="danger"
                  size="sm"
                  disabled={busy}
                  onClick={() =>
                    act(async () => {
                      await api(`/api/keywords/${row.keyword.id}`, { method: "DELETE" });
                      setSelected(overview.keywords.find((k) => k.keyword.id !== row.keyword.id)?.keyword.text ?? null);
                    })
                  }
                >
                  {d.common.delete}
                </Button>
                <Button
                  size="sm"
                  disabled={busy || Boolean(row.running)}
                  onClick={() =>
                    act(() => api(`/api/locations/${locationId}/scan`, { method: "POST", body: JSON.stringify({ keyword: row.keyword.text }) }))
                  }
                >
                  {row.running ? <Spinner /> : null}
                  {row.running ? d.common.scanning : d.common.scanNow}
                </Button>
              </div>
            </div>

            {row.latest && (
              <div className="grid gap-3 sm:grid-cols-3">
                <Stat label={d.common.avgRank} value={row.latest.avg_rank ?? "-"} help={d.report.metricsHelp.avg} />
                <Stat label={d.common.top3Pct} value={d.pct(row.latest.top3_pct)} help={d.report.metricsHelp.top3} />
                <Stat label={d.common.foundPct} value={d.pct(row.latest.found_pct)} help={d.report.metricsHelp.found} />
              </div>
            )}

            <Card>
              <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                <h3 className="font-semibold">{d.report.gridTitle}</h3>
                <Legend labels={d.report.legend} />
              </div>
              {view ? (
                <GridMap points={view.points} center={{ lat: view.scan.center_lat, lng: view.scan.center_lng }} title={view.scan.target.title} height={420} />
              ) : (
                <div className="flex h-64 items-center justify-center rounded-xl bg-canvas text-sm text-muted">
                  {row.running ? (
                    <span className="inline-flex items-center gap-2">
                      <Spinner /> {d.common.scanning}
                    </span>
                  ) : (
                    d.panel.never
                  )}
                </div>
              )}
            </Card>

            <Card>
              <h3 className="mb-2 font-semibold">{d.panel.trend}</h3>
              <TrendChart
                points={row.trend}
                locale={d.locale}
                top3Label={d.common.top3Pct}
                emptyText={d.locale === "en" ? "The trend appears after 2 scans." : "Trend, 2 taramadan sonra görünür."}
              />
            </Card>
          </>
        ) : (
          <Card className="text-center text-muted">{d.panel.never}</Card>
        )}
      </div>
    </div>
  );
}
