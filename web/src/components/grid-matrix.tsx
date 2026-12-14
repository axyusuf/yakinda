import { BAND_COLORS, rankBand } from "@/lib/grid";

/** Haritasız ızgara görünümü: açılış görseli, yazdırma ve küçük önizlemeler için. */
export function GridMatrix({
  size,
  ranks,
  cell = 34,
  centerIdx,
}: {
  size: number;
  ranks: (number | null)[];
  cell?: number;
  centerIdx?: number;
}) {
  return (
    <div
      className="grid gap-1.5"
      style={{ gridTemplateColumns: `repeat(${size}, ${cell}px)` }}
      role="img"
      aria-label="Sıralama ızgarası"
    >
      {ranks.map((r, i) => (
        <div
          key={i}
          className="rank-pin"
          style={{
            width: cell,
            height: cell,
            background: BAND_COLORS[rankBand(r)],
            outline: i === centerIdx ? "2px solid #0B1B2B" : undefined,
            fontSize: cell < 30 ? 11 : 13,
          }}
        >
          {r === null || r > 20 ? "20+" : r}
        </div>
      ))}
    </div>
  );
}

export function Legend({ labels }: { labels: { top3: string; mid: string; low: string; none: string } }) {
  return (
    <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
      {(["top3", "mid", "low", "none"] as const).map((b) => (
        <span key={b} className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-full" style={{ background: BAND_COLORS[b] }} />
          {labels[b]}
        </span>
      ))}
    </div>
  );
}
