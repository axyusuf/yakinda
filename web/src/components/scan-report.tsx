"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useDict } from "@/lib/i18n/client";
import type { ScanView } from "@/lib/views";
import { GridMap } from "./grid-map";
import { GridMatrix, Legend } from "./grid-matrix";
import { api, Stars } from "./business-picker";
import { Badge, Button, buttonClass, Card, ErrorText, Input, Spinner, Stat } from "./ui";

function scoreTone(n: number) {
  return n >= 75 ? "good" : n >= 50 ? "mid" : "bad";
}

export function ScanReport({ initial, publicMode }: { initial: ScanView; publicMode: boolean }) {
  const d = useDict();
  const [view, setView] = useState(initial);
  const { scan, points, profile } = view;
  const finished = scan.status === "done" || scan.status === "failed";

  useEffect(() => {
    if (finished) return;
    const t = setInterval(async () => {
      try {
        setView(await api<ScanView>(`/api/scans/${scan.id}`));
      } catch {
        // bir sonraki turda tekrar dene
      }
    }, 2500);
    return () => clearInterval(t);
  }, [finished, scan.id]);

  const centerIdx = Math.floor((scan.grid_size * scan.grid_size) / 2);
  const date = new Date(scan.finished_at ?? scan.created_at).toLocaleDateString(d.locale === "en" ? "en-GB" : "tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-muted">{d.report.title}</p>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{scan.target.title}</h1>
          <p className="mt-1 text-sm text-muted">
            &ldquo;{scan.keyword}&rdquo; · {scan.grid_size}×{scan.grid_size} · {scan.radius_km} km · {date}
          </p>
        </div>
        {finished && scan.status === "done" && (
          <div className="no-print flex gap-2">
            <Button variant="secondary" onClick={() => window.print()}>
              {d.common.print}
            </Button>
            {publicMode && (
              <Link href="/tara" className={buttonClass("secondary")}>
                {d.report.newScan}
              </Link>
            )}
          </div>
        )}
      </div>

      {!finished && (
        <Card tone="soft" className="flex items-center gap-3">
          <Spinner className="text-brand" />
          <div>
            <div className="font-semibold">{d.report.running}</div>
            <div className="text-sm text-muted">
              {d.report.runningSub} ({points.filter((p) => p.status === "done").length}/{points.length})
            </div>
          </div>
        </Card>
      )}
      {scan.status === "failed" && <ErrorText>{`${d.report.failed}: ${scan.error ?? ""}`}</ErrorText>}

      {scan.status === "done" && (
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat
            label={d.common.avgRank}
            value={scan.avg_rank ?? "-"}
            help={d.report.metricsHelp.avg}
            tone={(scan.avg_rank ?? 21) <= 3 ? "good" : (scan.avg_rank ?? 21) <= 10 ? "mid" : "bad"}
          />
          <Stat label={d.common.top3Pct} value={d.pct(scan.top3_pct)} help={d.report.metricsHelp.top3} tone={scoreTone(scan.top3_pct ?? 0)} />
          <Stat label={d.common.foundPct} value={d.pct(scan.found_pct)} help={d.report.metricsHelp.found} tone={scoreTone(scan.found_pct ?? 0)} />
        </div>
      )}

      <Card>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-semibold">{d.report.gridTitle}</h2>
            <p className="text-sm text-muted">{d.report.gridSub}</p>
          </div>
          <Legend labels={d.report.legend} />
        </div>
        <div className="no-print">
          <GridMap points={points} center={{ lat: scan.center_lat, lng: scan.center_lng }} title={scan.target.title} />
        </div>
        <div className="hidden justify-center py-2 print:flex">
          <GridMatrix size={scan.grid_size} ranks={points.map((p) => (p.status === "done" ? p.rank : null))} centerIdx={centerIdx} cell={36} />
        </div>
      </Card>

      {scan.status === "done" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-semibold">{d.report.profileTitle}</h2>
                <p className="text-sm text-muted">{d.report.profileSub}</p>
              </div>
              <div className={`text-3xl font-bold ${profile.score >= 75 ? "text-brand-dark" : profile.score >= 50 ? "text-[#8a5a00]" : "text-danger"}`}>
                {profile.score}
                <span className="text-base text-muted">/100</span>
              </div>
            </div>
            <ul className="mt-4 space-y-2.5">
              {profile.items.map((it) => {
                const s = d.score[it.key as keyof typeof d.score];
                return (
                  <li key={it.key} className="flex gap-3 text-sm">
                    <span className={it.ok ? "text-brand" : "text-danger"}>{it.ok ? "✓" : "✗"}</span>
                    <div>
                      <div className="font-medium">
                        {s?.l ?? it.key} <span className="text-xs text-muted">({it.points}/{it.max})</span>
                      </div>
                      {!it.ok && s && <div className="text-xs text-muted">{s.tip}</div>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>

          <Card>
            <h2 className="font-semibold">{d.report.compTitle}</h2>
            <p className="text-sm text-muted">{d.report.compSub}</p>
            <table className="mt-4 w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-muted">
                  <th className="pb-2 font-medium" />
                  <th className="pb-2 text-right font-medium">{d.common.rating}</th>
                  <th className="pb-2 text-right font-medium">{d.report.top3Count}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                <tr className="bg-brand-soft/60">
                  <td className="py-2 pr-2 font-semibold">
                    {scan.target.title} <Badge tone="green">{d.report.you}</Badge>
                  </td>
                  <td className="py-2 text-right">
                    <Stars rating={scan.target.rating} reviews={scan.target.reviews} />
                  </td>
                  <td className="py-2 text-right font-semibold tabular-nums">
                    {points.filter((p) => p.rank !== null && p.rank <= 3).length}/{points.length}
                  </td>
                </tr>
                {scan.competitors.map((c) => (
                  <tr key={c.cid}>
                    <td className="py-2 pr-2">{c.title}</td>
                    <td className="py-2 text-right">
                      <Stars rating={c.rating} reviews={c.reviews} />
                    </td>
                    <td className="py-2 text-right tabular-nums">
                      {c.top3}/{points.length}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {publicMode && scan.status === "done" && <LeadBox scanId={scan.id} />}
    </div>
  );
}

function LeadBox({ scanId }: { scanId: string }) {
  const d = useDict();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="no-print grid gap-6 md:grid-cols-2">
      <Card>
        <h2 className="font-semibold">{d.report.emailCta}</h2>
        <p className="mt-1 text-sm text-muted">{d.report.shareHint}</p>
        {sent ? (
          <p className="mt-4 rounded-lg bg-brand-soft p-3 text-sm font-medium text-brand-dark">{d.report.emailSent}</p>
        ) : (
          <form
            className="mt-4 flex gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              setErr("");
              setBusy(true);
              try {
                await api(`/api/scans/${scanId}/lead`, { method: "POST", body: JSON.stringify({ email }) });
                setSent(true);
              } catch (e) {
                setErr((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ornek@isletme.com" />
            <Button type="submit" disabled={busy}>
              {busy ? <Spinner /> : "→"}
            </Button>
          </form>
        )}
        <div className="mt-2">
          <ErrorText>{err}</ErrorText>
        </div>
      </Card>
      <Card tone="dark">
        <h2 className="text-lg font-semibold">{d.report.panelTitle}</h2>
        <p className="mt-1 text-sm text-white/70">{d.report.panelSub}</p>
        <Link href="/kayit" className={`${buttonClass("primary")} mt-4`}>
          {d.report.panelCta}
        </Link>
      </Card>
    </div>
  );
}
