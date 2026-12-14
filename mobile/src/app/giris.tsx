import { useState } from "react";
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSession } from "@/lib/session";
import { Button, Card, ErrorText, Field, Muted, Segmented } from "@/components/ui";
import { Logo } from "@/components/logo";
import { C } from "@/components/theme";

type Mode = "login" | "register";

export default function GirisScreen() {
  const { login, register, server, setServer } = useSession();
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [editServer, setEditServer] = useState(false);
  const [serverDraft, setServerDraft] = useState(server);

  async function submit() {
    setErr("");
    if (!email.trim() || !password) return setErr("E-posta ve şifre gerekli.");
    if (mode === "register" && name.trim().length < 2) return setErr("Adınızı yazın.");
    if (mode === "register" && password.length < 8) return setErr("Şifre en az 8 karakter olmalı.");
    setBusy(true);
    try {
      if (mode === "login") await login(email.trim(), password);
      else await register(name.trim(), email.trim(), password);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function saveServer() {
    setErr("");
    try {
      const url = await setServer(serverDraft);
      setServerDraft(url);
      setEditServer(false);
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.canvas }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 18, flexGrow: 1, justifyContent: "center", maxWidth: 480, width: "100%", alignSelf: "center" }} keyboardShouldPersistTaps="handled">
          <View style={{ gap: 10 }}>
            <Logo />
            <Text style={{ fontSize: 28, fontWeight: "800", color: C.ink, letterSpacing: -0.6, marginTop: 8 }}>Google Haritalar&apos;da kaçıncısın?</Text>
            <Muted>Sıralamanı, yorumlarını ve gönderilerini cebinden yönet.</Muted>
          </View>

          <Card style={{ gap: 14 }}>
            <Segmented<Mode>
              value={mode}
              onChange={(m) => {
                setMode(m);
                setErr("");
              }}
              options={[
                { value: "login", label: "Giriş yap" },
                { value: "register", label: "Ücretsiz dene" },
              ]}
            />
            {mode === "register" && <Field label="Ad soyad" value={name} onChangeText={setName} autoComplete="name" textContentType="name" />}
            <Field
              label="E-posta"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
            />
            <Field
              label="Şifre"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              textContentType={mode === "login" ? "password" : "newPassword"}
              hint={mode === "register" ? "En az 8 karakter · 14 gün ücretsiz, kart gerekmez" : undefined}
              onSubmitEditing={submit}
              returnKeyType="go"
            />
            <ErrorText>{err}</ErrorText>
            <Button title={mode === "login" ? "Giriş yap" : "Hesap oluştur"} onPress={submit} busy={busy} testID="auth-submit" />
          </Card>

          <Card style={{ gap: 10 }}>
            {editServer ? (
              <>
                <Field
                  label="Sunucu adresi"
                  value={serverDraft}
                  onChangeText={setServerDraft}
                  autoCapitalize="none"
                  keyboardType="url"
                  hint="Yakında web uygulamasının adresi (ör. https://yakinda.app)."
                />
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <Button title="Kaydet" small onPress={saveServer} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Button title="Vazgeç" small variant="secondary" onPress={() => setEditServer(false)} />
                  </View>
                </View>
              </>
            ) : (
              <Pressable onPress={() => setEditServer(true)} accessibilityRole="button" accessibilityLabel="Sunucu adresini değiştir">
                <Muted style={{ fontSize: 13 }}>
                  Sunucu: <Text style={{ color: C.ink, fontWeight: "600" }}>{server.replace(/^https?:\/\//, "")}</Text> · <Text style={{ color: C.brandDark, fontWeight: "600" }}>Değiştir</Text>
                </Muted>
              </Pressable>
            )}
          </Card>

          <Pressable onPress={() => Linking.openURL(`${server}/tara`)} accessibilityRole="link">
            <Text style={{ textAlign: "center", color: C.brandDark, fontWeight: "600" }}>Hesapsız ücretsiz harita taraması →</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
