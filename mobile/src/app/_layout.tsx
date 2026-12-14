import { useEffect } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { SessionProvider, useSession } from "@/lib/session";
import { Loading, Screen } from "@/components/ui";
import { C } from "@/components/theme";

/**
 * Oturum yönlendirmesi: girişsiz kullanıcı /giris'e, girişli kullanıcı /giris'ten ana ekrana.
 * Not: Stack.Protected web'de girişten sonra ana ekranı odaksız (donmuş) bırakıyordu; effect'ler çalışmıyordu.
 */
function useAuthRedirect(ready: boolean, signedIn: boolean) {
  const segments = useSegments();
  const router = useRouter();
  const inAuth = segments[0] === "giris";
  useEffect(() => {
    if (!ready) return;
    if (!signedIn && !inAuth) router.replace("/giris");
    else if (signedIn && inAuth) router.replace("/");
  }, [ready, signedIn, inAuth, router]);
}

function RootNav() {
  const { ready, user } = useSession();
  useAuthRedirect(ready, Boolean(user));
  if (!ready) {
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  }
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: C.white },
        headerTintColor: C.ink,
        headerTitleStyle: { fontWeight: "700" },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: C.canvas },
        headerBackButtonDisplayMode: "minimal",
      }}
    >
      <Stack.Screen name="index" options={{ title: "Konumlarım" }} />
      <Stack.Screen name="konum/[id]" options={{ title: "" }} />
      <Stack.Screen name="hesap" options={{ title: "Hesap" }} />
      <Stack.Screen name="giris" options={{ headerShown: false, title: "Giriş" }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <SessionProvider>
        <StatusBar style="dark" />
        <RootNav />
      </SessionProvider>
    </SafeAreaProvider>
  );
}
