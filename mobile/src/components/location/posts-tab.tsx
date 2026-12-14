import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { useSession } from "@/lib/session";
import { currentMonth, monthLabel, POST_KIND, shiftMonth, shortDate } from "@/lib/format";
import type { Post } from "@/lib/types";
import { Badge, Button, Card, ErrorText, Loading, Muted } from "@/components/ui";
import { C } from "@/components/theme";

export function PostsTab({ locationId }: { locationId: string }) {
  const { api } = useSession();
  const [month, setMonth] = useState(currentMonth());
  // Gönderiler ayıyla birlikte tutulur: ay değişince eski ayın listesi görünmez.
  const [loaded, setLoaded] = useState<{ month: string; items: Post[] } | null>(null);
  const items = loaded && loaded.month === month ? loaded.items : null;
  const setItems = (fn: (xs: Post[]) => Post[]) => setLoaded((l) => (l ? { ...l, items: fn(l.items) } : l));
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    api<{ items: Post[] }>(`/api/locations/${locationId}/posts?month=${month}`).then(
      (r) => alive && setLoaded({ month, items: r.items }),
      (e) => {
        if (!alive) return;
        setErr((e as Error).message);
        setLoaded({ month, items: [] });
      },
    );
    return () => {
      alive = false;
    };
  }, [api, locationId, month]);

  async function generate() {
    setErr("");
    setBusy(true);
    try {
      const r = await api<{ items: Post[] }>(`/api/locations/${locationId}/posts`, { method: "POST", json: { month } });
      setLoaded({ month, items: r.items });
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <NavBtn label="←" a11y="Önceki ay" onPress={() => setMonth((m) => shiftMonth(m, -1))} />
        <Text style={{ fontSize: 16, fontWeight: "700", color: C.ink, textTransform: "capitalize" }}>{monthLabel(month)}</Text>
        <NavBtn label="→" a11y="Sonraki ay" onPress={() => setMonth((m) => shiftMonth(m, 1))} />
      </View>
      <ErrorText>{err}</ErrorText>
      {items === null ? (
        <Loading />
      ) : items.length === 0 ? (
        <Card style={{ gap: 10, alignItems: "center" }}>
          <Muted style={{ textAlign: "center" }}>Bu ay için gönderi yok. Ayda 4 hazır İşletme Profili gönderisi hazırlayalım.</Muted>
          <Button title="Bu ayın gönderilerini hazırla" busy={busy} onPress={generate} />
        </Card>
      ) : (
        <>
          {items.map((p) => (
            <PostCard key={p.id} post={p} onChange={(np) => setItems((xs) => xs.map((x) => (x.id === np.id ? np : x)))} onError={setErr} />
          ))}
          <Button title="Yeniden hazırla" variant="secondary" small busy={busy} onPress={generate} />
          <Muted style={{ fontSize: 12, textAlign: "center" }}>Yayınlanmış gönderiler korunur; diğerleri yeniden yazılır.</Muted>
        </>
      )}
    </View>
  );
}

function PostCard({ post: p, onChange, onError }: { post: Post; onChange: (p: Post) => void; onError: (m: string) => void }) {
  const { api } = useSession();
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const published = p.status === "published";
  return (
    <Card style={{ gap: 8 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <View style={{ flexDirection: "row", gap: 6 }}>
          <Badge>{POST_KIND[p.kind] ?? p.kind}</Badge>
          <Badge tone={published ? "green" : "amber"}>{published ? "Yayınlandı" : "Taslak"}</Badge>
        </View>
        <Muted style={{ fontSize: 12 }}>{shortDate(p.scheduled_for)}</Muted>
      </View>
      <Text style={{ fontWeight: "700", fontSize: 16, color: C.ink }}>{p.title}</Text>
      <Text style={{ color: C.ink, lineHeight: 21 }}>{p.body}</Text>
      {p.cta ? <Muted style={{ fontSize: 12 }}>Buton: {p.cta}</Muted> : null}
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        <Button
          small
          variant="secondary"
          title={copied ? "Kopyalandı ✓" : "Kopyala"}
          onPress={async () => {
            await Clipboard.setStringAsync(`${p.title}\n\n${p.body}`);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
        />
        {!published ? (
          <Button
            small
            title="Google'da yayınladım"
            busy={busy}
            onPress={async () => {
              onError("");
              setBusy(true);
              try {
                const r = await api<{ post: Post }>(`/api/posts/${p.id}`, { method: "PATCH", json: { status: "published" } });
                onChange(r.post);
              } catch (e) {
                onError((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          />
        ) : null}
      </View>
    </Card>
  );
}

function NavBtn({ label, a11y, onPress }: { label: string; a11y: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      hitSlop={8}
      style={{ width: 40, height: 40, borderRadius: 10, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center", backgroundColor: C.white }}
    >
      <Text style={{ fontSize: 18, color: C.ink }}>{label}</Text>
    </Pressable>
  );
}
