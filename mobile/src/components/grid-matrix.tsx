import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { BAND_COLORS, BAND_LABELS, rankBand, rankLabel, type Band } from "@/lib/format";
import type { ScanPoint } from "@/lib/types";
import { C } from "./theme";

/** Izgara: her nokta o konumdan yapılan aramadaki sıra. Dokunulan noktanın ilk 3'ü altta gösterilir. */
export function GridMatrix({ points, size }: { points: ScanPoint[]; size: number }) {
  const [sel, setSel] = useState<number | null>(null);
  const center = Math.floor((size * size) / 2);
  const rows = Array.from({ length: size }, (_, r) => points.filter((p) => p.row === r).sort((a, b) => a.col - b.col));
  const picked = sel === null ? null : points.find((p) => p.idx === sel) ?? null;
  const dot = size >= 9 ? 28 : size >= 7 ? 34 : 42;

  return (
    <View>
      <View style={{ alignItems: "center", gap: 6 }} accessibilityLabel="Sıralama ızgarası">
        {rows.map((row, r) => (
          <View key={r} style={{ flexDirection: "row", gap: 6 }}>
            {row.map((p) => {
              const band = rankBand(p.rank);
              const on = sel === p.idx;
              return (
                <Pressable
                  key={p.idx}
                  onPress={() => setSel(on ? null : p.idx)}
                  accessibilityRole="button"
                  accessibilityLabel={`Satır ${p.row + 1}, sütun ${p.col + 1}: ${p.rank == null ? "ilk 20'de yok" : `${p.rank}. sıra`}`}
                  style={[
                    s.dot,
                    { width: dot, height: dot, borderRadius: dot / 2, backgroundColor: p.status === "pending" ? C.line : BAND_COLORS[band] },
                    p.idx === center && s.center,
                    on && s.selected,
                  ]}
                >
                  <Text style={[s.dotText, dot < 32 && { fontSize: 11 }]}>{p.status === "pending" ? "·" : rankLabel(p.rank)}</Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      <Legend />
      {picked ? (
        <View style={s.popup}>
          <Text style={{ fontWeight: "700", color: C.ink, marginBottom: 4 }}>
            Bu noktada: {picked.rank == null ? "ilk 20'de yoksun" : `${picked.rank}. sıradasın`}
          </Text>
          {picked.top.slice(0, 3).map((t, i) => (
            <Text key={i} style={{ color: C.muted, fontSize: 13 }} numberOfLines={1}>
              {i + 1}. {t.title}
              {t.rating ? `  ★ ${t.rating}` : ""}
            </Text>
          ))}
        </View>
      ) : (
        <Text style={s.tip}>{"Bir noktaya dokun: orada ilk 3'te kim var gör."}</Text>
      )}
    </View>
  );
}

export function Legend() {
  return (
    <View style={s.legend}>
      {(Object.keys(BAND_COLORS) as Band[]).map((b) => (
        <View key={b} style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: BAND_COLORS[b] }} />
          <Text style={{ fontSize: 12, color: C.muted }}>{BAND_LABELS[b]}</Text>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  dot: { alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: C.white },
  center: { borderColor: C.ink, borderWidth: 3 },
  selected: { transform: [{ scale: 1.15 }], borderColor: C.ink },
  dotText: { color: C.white, fontWeight: "800", fontSize: 13 },
  legend: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 12, marginTop: 14 },
  popup: { marginTop: 12, backgroundColor: C.canvas, borderRadius: 12, padding: 12 },
  tip: { marginTop: 12, textAlign: "center", fontSize: 12, color: C.muted },
});
