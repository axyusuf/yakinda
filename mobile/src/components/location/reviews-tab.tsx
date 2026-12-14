import { useCallback, useEffect, useState } from "react";
import { Linking, Text, TextInput, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { useSession } from "@/lib/session";
import { dateTime, REVIEW_STATUS, shortDate, stars } from "@/lib/format";
import type { Review, ReviewsResponse } from "@/lib/types";
import { Badge, Button, Card, ErrorText, Loading, Muted, Segmented } from "@/components/ui";
import { C } from "@/components/theme";

type Filter = "pending" | "all";
const PENDING = new Set(["new", "draft", "approved"]);

export function ReviewsTab({ locationId }: { locationId: string }) {
  const { api } = useSession();
  const [data, setData] = useState<ReviewsResponse | null>(null);
  const [filter, setFilter] = useState<Filter>("pending");
  const [err, setErr] = useState("");
  const [syncing, setSyncing] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await api<ReviewsResponse>(`/api/locations/${locationId}/reviews`));
    } catch (e) {
      setErr((e as Error).message);
    }
  }, [api, locationId]);

  useEffect(() => {
    let alive = true;
    api<ReviewsResponse>(`/api/locations/${locationId}/reviews`).then(
      (d) => alive && setData(d),
      (e) => alive && setErr((e as Error).message),
    );
    return () => {
      alive = false;
    };
  }, [api, locationId]);

  if (!data) return err ? <ErrorText>{err}</ErrorText> : <Loading />;
  const items = filter === "pending" ? data.items.filter((r) => PENDING.has(r.status)) : data.items;
  const replace = (r: Review) => setData((d) => (d ? { ...d, items: d.items.map((x) => (x.id === r.id ? { ...x, ...r } : x)) } : d));

  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
        <View style={{ flex: 1 }}>
          <Segmented<Filter>
            value={filter}
            onChange={setFilter}
            options={[
              { value: "pending", label: `Bekleyen (${data.items.filter((r) => PENDING.has(r.status)).length})` },
              { value: "all", label: "Tümü" },
            ]}
          />
        </View>
        <Button
          small
          variant="secondary"
          title="Yorumları çek"
          busy={syncing || data.syncing}
          onPress={async () => {
            setErr("");
            setSyncing(true);
            try {
              await api(`/api/locations/${locationId}/reviews/sync`, { method: "POST" });
              await load();
            } catch (e) {
              setErr((e as Error).message);
            } finally {
              setSyncing(false);
            }
          }}
        />
      </View>
      <Muted style={{ fontSize: 12 }}>
        Son çekim: {dateTime(data.synced_at)}. Cevabı kopyala, &ldquo;Google&apos;da aç&rdquo; ile yoruma yapıştır. Tek tıkla yayın, Google onayından sonra açılacak.
      </Muted>
      <ErrorText>{err}</ErrorText>
      {items.length === 0 ? (
        <Card>
          <Muted>{filter === "pending" ? "Bekleyen yorum yok. Harika!" : "Henüz yorum yok."}</Muted>
        </Card>
      ) : (
        items.map((r) => <ReviewCard key={r.id} review={r} googleUrl={data.google_url} onChange={replace} onError={setErr} />)
      )}
    </View>
  );
}

function ReviewCard({ review: r, googleUrl, onChange, onError }: { review: Review; googleUrl: string; onChange: (r: Review) => void; onError: (m: string) => void }) {
  const { api } = useSession();
  const [text, setText] = useState(r.draft_text ?? "");
  const [busy, setBusy] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const editable = r.status !== "published" && r.status !== "skipped";

  async function patch(body: object, key: string) {
    onError("");
    setBusy(key);
    try {
      const res = await api<{ review: Review }>(`/api/reviews/${r.id}`, { method: "PATCH", json: body });
      onChange(res.review);
      return res.review;
    } catch (e) {
      onError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  // Düzenlenmiş metin onaydan önce kaydedilir (sunucu metin değişince onayı sıfırlar).
  async function saveIfChanged() {
    if (text.trim() && text !== (r.draft_text ?? "")) await patch({ draft_text: text }, "save");
  }

  return (
    <Card style={{ gap: 10, borderColor: r.needs_attention && editable ? "#F3C5C5" : C.line }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: "700", color: C.ink }}>
            {r.author} <Text style={{ color: C.amber }}>{stars(r.rating)}</Text>
          </Text>
          <Muted style={{ fontSize: 12 }}>{shortDate(r.published_at)}</Muted>
        </View>
        <Badge tone={r.status === "published" ? "green" : r.status === "approved" ? "green" : r.status === "skipped" ? "gray" : "amber"}>
          {REVIEW_STATUS[r.status] ?? r.status}
        </Badge>
      </View>
      {r.text ? <Text style={{ color: C.ink, lineHeight: 21 }}>{r.text}</Text> : <Muted>(yalnızca puan)</Muted>}
      {r.needs_attention && editable ? <Text style={{ color: C.danger, fontSize: 13, fontWeight: "600" }}>Olumsuz yorum: cevabı mutlaka kontrol et.</Text> : null}
      {r.owner_answer ? (
        <View style={{ backgroundColor: C.canvas, borderRadius: 10, padding: 10 }}>
          <Muted style={{ fontSize: 12 }}>İşletme cevabı</Muted>
          <Text style={{ color: C.ink }}>{r.owner_answer}</Text>
        </View>
      ) : editable ? (
        <>
          <TextInput
            value={text}
            onChangeText={setText}
            onBlur={saveIfChanged}
            multiline
            accessibilityLabel="Cevap taslağı"
            style={{ borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, minHeight: 140, textAlignVertical: "top", color: C.ink, fontSize: 15, backgroundColor: C.white }}
          />
          {r.draft_model ? <Muted style={{ fontSize: 11 }}>{r.draft_model === "sablon" ? "şablon" : `AI: ${r.draft_model.split("/").pop()}`}</Muted> : null}
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            <Button
              small
              variant="secondary"
              title={copied ? "Kopyalandı ✓" : "Kopyala"}
              onPress={async () => {
                await Clipboard.setStringAsync(text);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
            />
            <Button small variant="secondary" title="Google'da aç ↗" onPress={() => Linking.openURL(googleUrl)} />
            {r.status === "approved" ? (
              <Button small title="Google'da yayınladım" busy={busy === "pub"} onPress={() => patch({ status: "published" }, "pub")} />
            ) : (
              <Button
                small
                title="Onayla"
                busy={busy === "ok"}
                onPress={async () => {
                  await saveIfChanged();
                  await patch({ status: "approved" }, "ok");
                }}
              />
            )}
            <Button
              small
              variant="ghost"
              title="Yeniden yaz"
              busy={busy === "regen"}
              onPress={async () => {
                onError("");
                setBusy("regen");
                try {
                  const res = await api<{ review: Review }>(`/api/reviews/${r.id}/regenerate`, { method: "POST" });
                  setText(res.review.draft_text ?? "");
                  onChange(res.review);
                } catch (e) {
                  onError((e as Error).message);
                } finally {
                  setBusy(null);
                }
              }}
            />
            <Button small variant="ghost" title="Atla" busy={busy === "skip"} onPress={() => patch({ status: "skipped" }, "skip")} />
          </View>
        </>
      ) : r.draft_text ? (
        <View style={{ backgroundColor: C.canvas, borderRadius: 10, padding: 10 }}>
          <Text style={{ color: C.ink }}>{r.draft_text}</Text>
        </View>
      ) : null}
    </Card>
  );
}
