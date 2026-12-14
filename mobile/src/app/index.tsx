import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, Linking, Pressable, RefreshControl, Text, View } from "react-native";
import { Link, Stack, useFocusEffect, useRouter } from "expo-router";
import { useSession } from "@/lib/session";
import { pct, trialDaysLeft } from "@/lib/format";
import type { LocationSummary } from "@/lib/types";
import { Badge, Button, Card, ErrorText, H2, Loading, Muted } from "@/components/ui";
import { C } from "@/components/theme";

export default function KonumlarScreen() {
  const { api, user, server } = useSession();
  const router = useRouter();
  const [items, setItems] = useState<LocationSummary[] | null>(null);
  const [err, setErr] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await api<{ items: LocationSummary[] }>("/api/locations");
      setItems(r.items);
      setErr("");
    } catch (e) {
      setErr((e as Error).message);
      setItems((x) => x ?? []);
    }
  }, [api]);

  // İlk yükleme: girişten korumalı yönlendirmeyle gelindiğinde odak olayı gelmeyebiliyor (web'de görüldü).
  useEffect(() => {
    if (!user) return; // yönlendirme sürerken istek atma
    let alive = true;
    api<{ items: LocationSummary[] }>("/api/locations").then(
      (r) => alive && setItems(r.items),
      (e) => {
        if (!alive) return;
        setErr((e as Error).message);
        setItems((x) => x ?? []);
      },
    );
    return () => {
      alive = false;
    };
  }, [api, user]);

  // Geri dönüşte tazele (konum detayında tarama yapılmış olabilir). İlk odakta atlanır: yukarıdaki yükleme yeterli.
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      load();
    }, [load]),
  );

  const days = user?.trial ? trialDaysLeft(user.trial_ends_at) : 0;

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Link href="/hesap" asChild>
              <Pressable accessibilityRole="button" accessibilityLabel="Hesap" hitSlop={10} style={{ paddingHorizontal: 6 }}>
                <Text style={{ fontWeight: "700", color: C.brandDark }}>Hesap</Text>
              </Pressable>
            </Link>
          ),
        }}
      />
      {items === null ? (
        <Loading />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(i) => i.location.id}
          contentContainerStyle={{ padding: 16, gap: 12, maxWidth: 640, width: "100%", alignSelf: "center" }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={async () => {
                setRefreshing(true);
                await load();
                setRefreshing(false);
              }}
            />
          }
          ListHeaderComponent={
            <View style={{ gap: 12 }}>
              {user?.trial ? (
                <Card tone="soft" style={{ paddingVertical: 10 }}>
                  <Text style={{ color: C.brandDark, fontWeight: "600", textAlign: "center" }}>Deneme süren: {days} gün kaldı</Text>
                </Card>
              ) : null}
              {user?.plan === "free" ? (
                <Card style={{ borderColor: "#F3C5C5" }}>
                  <Text style={{ color: C.danger, fontWeight: "600" }}>Deneme süren bitti. Takip için bir plan seç.</Text>
                </Card>
              ) : null}
              <ErrorText>{err}</ErrorText>
            </View>
          }
          ListEmptyComponent={
            <Card style={{ alignItems: "center", gap: 10, paddingVertical: 28 }}>
              <H2>Henüz konum yok</H2>
              <Muted style={{ textAlign: "center" }}>İşletmeni web panelinden ekle; birkaç dakika içinde ilk sıralama haritan burada görünür.</Muted>
              <Button title="Web panelinde konum ekle" onPress={() => Linking.openURL(`${server}/panel/yeni`)} />
            </Card>
          }
          renderItem={({ item }) => {
            const l = item.latest;
            return (
              <Pressable
                onPress={() => router.push({ pathname: "/konum/[id]", params: { id: item.location.id } })}
                accessibilityRole="button"
                accessibilityLabel={`${item.location.name} konumunu aç`}
                style={({ pressed }) => [{ opacity: pressed ? 0.85 : 1 }]}
              >
                <Card style={{ gap: 12 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                    <View style={{ flex: 1 }}>
                      <H2>{item.location.name}</H2>
                      <Muted style={{ fontSize: 13 }}>{[item.location.category, item.location.city].filter(Boolean).join(" · ")}</Muted>
                    </View>
                    {item.pendingReviews > 0 ? <Badge tone="amber">{`${item.pendingReviews} yorum bekliyor`}</Badge> : null}
                  </View>
                  <View style={{ flexDirection: "row", gap: 16 }}>
                    <Metric label="Ort. sıra" value={l?.avg_rank != null ? String(l.avg_rank) : "—"} />
                    <Metric label="İlk 3" value={l ? pct(l.top3_pct) : "—"} />
                    <Metric label="Kelime" value={l ? `"${l.keyword}"` : "taranıyor…"} flex />
                  </View>
                </Card>
              </Pressable>
            );
          }}
        />
      )}
    </>
  );
}

function Metric({ label, value, flex }: { label: string; value: string; flex?: boolean }) {
  return (
    <View style={flex ? { flex: 1 } : undefined}>
      <Text style={{ fontSize: 11, color: C.muted, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.4 }}>{label}</Text>
      <Text style={{ fontSize: 18, fontWeight: "800", color: C.ink, fontVariant: ["tabular-nums"] }} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}
