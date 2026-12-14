import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSession } from "@/lib/session";
import { dateTime, pct, shortDate, trendSummary } from "@/lib/format";
import type { LocationDetail, ScanView } from "@/lib/types";
import { GridMatrix } from "@/components/grid-matrix";
import { Button, Card, ErrorText, H2, Loading, Muted, Stat } from "@/components/ui";
import { C } from "@/components/theme";

export function RankingTab({ detail, reload }: { detail: LocationDetail; reload: () => Promise<void> }) {
  const { api } = useSession();
  const [selected, setSelected] = useState(detail.keywords[0]?.keyword.text ?? null);
  const [loaded, setLoaded] = useState<ScanView | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const row = detail.keywords.find((k) => k.keyword.text === selected) ?? null;
  const latestId = row?.latest?.id ?? null;
  const anyRunning = detail.keywords.some((k) => k.running);
  // Seçili kelimenin son taramasına ait olmayan haritayı gösterme.
  const view = loaded && loaded.scan.id === latestId ? loaded : null;

  // Tarama sürerken 3 sn'de bir tazele.
  useEffect(() => {
    if (!anyRunning) return;
    const t = setInterval(() => reload().catch(() => undefined), 3000);
    return () => clearInterval(t);
  }, [anyRunning, reload]);

  useEffect(() => {
    if (!latestId) return;
    let alive = true;
    api<ScanView>(`/api/scans/${latestId}`)
      .then((v) => alive && setLoaded(v))
      .catch((e) => alive && setErr((e as Error).message));
    return () => {
      alive = false;
    };
  }, [api, latestId]);

  if (detail.keywords.length === 0) {
    return (
      <Card>
        <Muted>Bu konum için takip edilen kelime yok. Kelimeleri web panelinden ekleyebilirsin.</Muted>
      </Card>
    );
  }

  const trend = row ? trendSummary(row.trend) : null;

  return (
    <View style={{ gap: 14 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {detail.keywords.map((k) => {
          const on = k.keyword.text === selected;
          return (
            <Pressable
              key={k.keyword.id}
              onPress={() => setSelected(k.keyword.text)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: 999,
                borderWidth: 1,
                borderColor: on ? C.brand : C.line,
                backgroundColor: on ? C.brandSoft : C.white,
              }}
            >
              <Text style={{ fontWeight: "600", color: on ? C.brandDark : C.ink }}>
                {k.keyword.text}
                {k.running ? " ⏳" : k.latest ? `  Ø${k.latest.avg_rank}` : ""}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {row ? (
        <>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
            <View style={{ flex: 1 }}>
              <H2>&ldquo;{row.keyword.text}&rdquo;</H2>
              <Muted style={{ fontSize: 12 }}>Son tarama: {row.latest ? dateTime(row.latest.finished_at ?? row.latest.created_at) : "henüz yok"}</Muted>
            </View>
            <Button
              small
              title={row.running ? "Taranıyor…" : "Şimdi tara"}
              busy={busy || Boolean(row.running)}
              onPress={async () => {
                setErr("");
                setBusy(true);
                try {
                  await api(`/api/locations/${detail.location.id}/scan`, { method: "POST", json: { keyword: row.keyword.text } });
                  await reload();
                } catch (e) {
                  setErr((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            />
          </View>
          <ErrorText>{err}</ErrorText>

          {row.latest ? (
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Stat label="Ort. sıra" value={row.latest.avg_rank ?? "—"} />
              <Stat label="İlk 3" value={pct(row.latest.top3_pct)} />
              <Stat label="Görünür" value={pct(row.latest.found_pct)} />
            </View>
          ) : null}

          <Card>
            <H2>Izgara haritası</H2>
            <Muted style={{ fontSize: 12, marginBottom: 14 }}>Her nokta, o konumdan yapılan aramada kaçıncı çıktığını gösterir. Ortadaki nokta işletmen.</Muted>
            {view ? (
              <GridMatrix points={view.points} size={view.scan.grid_size} />
            ) : row.running || (latestId && !loaded) ? (
              <Loading />
            ) : (
              <Muted>Henüz taranmadı.</Muted>
            )}
          </Card>

          {trend ? (
            <Card style={{ gap: 8 }}>
              <H2>Trend</H2>
              <Text style={{ color: trend.better ? C.brandDark : trend.worse ? C.danger : C.muted, fontWeight: "700" }}>{trend.text}</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {row.trend.slice(-6).map((p) => (
                  <View key={p.at} style={{ backgroundColor: C.canvas, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 }}>
                    <Text style={{ fontSize: 12, color: C.muted }}>
                      {shortDate(p.at)} · <Text style={{ color: C.ink, fontWeight: "700" }}>Ø{p.avg_rank}</Text>
                    </Text>
                  </View>
                ))}
              </View>
            </Card>
          ) : null}

          {detail.competitors.length > 0 ? (
            <Card style={{ gap: 8 }}>
              <H2>Güçlü rakipler</H2>
              <Muted style={{ fontSize: 12 }}>Izgarada en sık ilk 3&apos;te çıkanlar (son tarama)</Muted>
              {detail.competitors.slice(0, 5).map((c) => (
                <View key={c.cid} style={{ flexDirection: "row", justifyContent: "space-between", gap: 8, paddingVertical: 4 }}>
                  <Text style={{ flex: 1, color: C.ink }} numberOfLines={1}>
                    {c.title}
                  </Text>
                  <Text style={{ color: C.muted, fontSize: 13 }}>
                    {c.rating ? `★ ${c.rating} · ` : ""}ilk 3: {c.top3}
                  </Text>
                </View>
              ))}
            </Card>
          ) : null}
        </>
      ) : null}
    </View>
  );
}
