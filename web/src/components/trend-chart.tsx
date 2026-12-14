"use client";

import { useState } from "react";

export interface TrendPoint {
  at: string;
  avg_rank: number | null;
  top3_pct: number | null;
}

const W = 560;
const H = 170;
const PAD = { l: 34, r: 40, t: 12, b: 26 };

/**
 * Tek seri çizgi: ortalama sıra (1 üstte — düşük sıra iyidir). Lejant yok (tek seri, başlık anlatır),
 * son değer doğrudan etiketli, üzerine gelince en yakın tarihe oturan dikey çizgi + ipucu.
 */
export function TrendChart({
  points,
  locale,
  emptyText,
  top3Label,
}: {
  points: TrendPoint[];
  locale: string;
  emptyText: string;
  top3Label: string;
}) {
  const data = points.filter((p) => p.avg_rank !== null) as (TrendPoint & { avg_rank: number })[];
  const [hover, setHover] = useState<number | null>(null);
  if (data.length < 2) return <p className="py-6 text-center text-sm text-muted">{emptyText}</p>;

  const pct = (n: number | null | undefined) => (locale === "en" ? `${n ?? 0}%` : `%${n ?? 0}`);
  const fmt = (s: string) => new Date(s).toLocaleDateString(locale === "en" ? "en-GB" : "tr-TR", { day: "numeric", month: "short" });
  const worst = Math.max(...data.map((p) => p.avg_rank));
  const maxRank = worst <= 9 ? 10 : worst <= 14 ? 15 : 21;
  const x = (i: number) => PAD.l + (i * (W - PAD.l - PAD.r)) / (data.length - 1);
  const y = (r: number) => PAD.t + ((r - 1) * (H - PAD.t - PAD.b)) / (maxRank - 1);
  const ticks = [1, 5, 10, 15, 20].filter((t) => t <= maxRank);
  const path = data.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.avg_rank).toFixed(1)}`).join(" ");
  const last = data[data.length - 1];

  function onMove(e: React.PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    let best = 0;
    for (let i = 1; i < data.length; i++) if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i;
    setHover(best);
  }

  const h = hover !== null ? data[hover] : null;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full touch-none select-none"
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
        role="img"
        aria-label={locale === "en" ? "Average rank trend" : "Ortalama sıra trendi"}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} stroke="#E3E8EE" strokeWidth={1} />
            <text x={PAD.l - 8} y={y(t) + 4} textAnchor="end" fontSize={11} fill="#5B6B7B">
              {t}
            </text>
          </g>
        ))}
        <text x={PAD.l} y={H - 6} fontSize={11} fill="#5B6B7B">
          {fmt(data[0].at)}
        </text>
        <text x={W - PAD.r} y={H - 6} fontSize={11} fill="#5B6B7B" textAnchor="end">
          {fmt(last.at)}
        </text>
        <path d={path} fill="none" stroke="#0E9F6E" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={x(data.length - 1)} cy={y(last.avg_rank)} r={4.5} fill="#0E9F6E" stroke="#fff" strokeWidth={2} />
        <text x={x(data.length - 1) + 8} y={y(last.avg_rank) + 4} fontSize={12} fontWeight={700} fill="#0B1B2B">
          {last.avg_rank}
        </text>
        {h && hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={H - PAD.b} stroke="#0B1B2B" strokeOpacity={0.35} strokeWidth={1} />
            <circle cx={x(hover)} cy={y(h.avg_rank)} r={5} fill="#0E9F6E" stroke="#fff" strokeWidth={2} />
          </g>
        )}
      </svg>
      {h && hover !== null && (
        <div
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg border border-line bg-white px-3 py-2 text-xs shadow-md"
          style={{ left: `${(x(hover) / W) * 100}%` }}
        >
          <div className="font-semibold">{fmt(h.at)}</div>
          <div className="tabular-nums text-muted">
            Ø {h.avg_rank} · {top3Label}: {pct(h.top3_pct)}
          </div>
        </div>
      )}
      <table className="sr-only">
        <tbody>
          {data.map((p) => (
            <tr key={p.at}>
              <td>{fmt(p.at)}</td>
              <td>{p.avg_rank}</td>
              <td>{pct(p.top3_pct)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
