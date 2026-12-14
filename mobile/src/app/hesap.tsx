import { useState } from "react";
import { Linking, ScrollView, Text, View } from "react-native";
import { useSession } from "@/lib/session";
import { trialDaysLeft } from "@/lib/format";
import { Badge, Button, Card, ErrorText, Field, H2, Muted } from "@/components/ui";
import { C } from "@/components/theme";

const PLAN_NAMES: Record<string, string> = { free: "Ücretsiz", esnaf: "Esnaf", pro: "Pro", ajans: "Ajans" };

export default function HesapScreen() {
  const { user, server, setServer, logout } = useSession();
  const [draft, setDraft] = useState(server);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  if (!user) return null;
  const l = user.limits;

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12, maxWidth: 640, width: "100%", alignSelf: "center" }}>
      <Card style={{ gap: 6 }}>
        <H2>{user.name}</H2>
        <Muted>{user.email}</Muted>
        <View style={{ flexDirection: "row", gap: 6, marginTop: 6 }}>
          <Badge tone={user.plan === "free" ? "red" : "green"}>{PLAN_NAMES[user.plan] ?? user.plan}</Badge>
          {user.trial ? <Badge tone="amber">{`Deneme · ${trialDaysLeft(user.trial_ends_at)} gün`}</Badge> : null}
        </View>
      </Card>

      <Card style={{ gap: 8 }}>
        <H2>Plan hakların</H2>
        <Row k="Konum" v={l.locations} />
        <Row k="Konum başına kelime" v={l.keywordsPerLocation} />
        <Row k="En büyük ızgara" v={`${l.maxGrid}×${l.maxGrid}`} />
        <Row k="Aylık elle tarama" v={l.manualScansPerMonth} />
        <Muted style={{ fontSize: 12, marginTop: 4 }}>Plan değişikliği ve ödeme web panelinden yapılır.</Muted>
      </Card>

      <Card style={{ gap: 10 }}>
        <Field label="Sunucu adresi" value={draft} onChangeText={setDraft} autoCapitalize="none" keyboardType="url" />
        <Button
          title="Adresi kaydet"
          variant="secondary"
          small
          onPress={async () => {
            setErr("");
            setMsg("");
            try {
              const u = await setServer(draft);
              setDraft(u);
              setMsg("Kaydedildi. Yeni sunucuda tekrar giriş yapmanız gerekebilir.");
            } catch (e) {
              setErr((e as Error).message);
            }
          }}
        />
        {msg ? <Text style={{ color: C.brandDark, fontSize: 13 }}>{msg}</Text> : null}
        <ErrorText>{err}</ErrorText>
      </Card>

      <Button title="Web panelini aç" variant="secondary" onPress={() => Linking.openURL(`${server}/panel`)} />
      <Button
        title="Çıkış yap"
        variant="danger"
        busy={busy}
        onPress={async () => {
          setBusy(true);
          await logout();
        }}
      />
    </ScrollView>
  );
}

function Row({ k, v }: { k: string; v: string | number }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
      <Muted>{k}</Muted>
      <Text style={{ fontWeight: "700", color: C.ink }}>{v}</Text>
    </View>
  );
}
