import { useCallback, useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";
import { useSession } from "@/lib/session";
import type { LocationDetail } from "@/lib/types";
import { ErrorText, Loading, Muted, Segmented } from "@/components/ui";
import { RankingTab } from "@/components/location/ranking-tab";
import { ReviewsTab } from "@/components/location/reviews-tab";
import { PostsTab } from "@/components/location/posts-tab";

type Tab = "siralama" | "yorumlar" | "gonderiler";

export default function KonumScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { api, user } = useSession();
  const [detail, setDetail] = useState<LocationDetail | null>(null);
  const [err, setErr] = useState("");
  const [tab, setTab] = useState<Tab>("siralama");

  const load = useCallback(async () => {
    try {
      setDetail(await api<LocationDetail>(`/api/locations/${id}`));
      setErr("");
    } catch (e) {
      setErr((e as Error).message);
    }
  }, [api, id]);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    api<LocationDetail>(`/api/locations/${id}`).then(
      (d) => alive && setDetail(d),
      (e) => alive && setErr((e as Error).message),
    );
    return () => {
      alive = false;
    };
  }, [api, id, user]);

  return (
    <>
      <Stack.Screen options={{ title: detail?.location.name ?? "" }} />
      {!detail && !err ? (
        <Loading />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14, maxWidth: 640, width: "100%", alignSelf: "center" }} keyboardShouldPersistTaps="handled">
          <ErrorText>{err}</ErrorText>
          {detail ? (
            <>
              <View>
                <Muted style={{ fontSize: 13 }}>{[detail.location.category, detail.location.address, detail.location.city].filter(Boolean).join(" · ")}</Muted>
              </View>
              <Segmented<Tab>
                value={tab}
                onChange={setTab}
                options={[
                  { value: "siralama", label: "Sıralama" },
                  { value: "yorumlar", label: "Yorumlar" },
                  { value: "gonderiler", label: "Gönderiler" },
                ]}
              />
              {tab === "siralama" && <RankingTab detail={detail} reload={load} />}
              {tab === "yorumlar" && <ReviewsTab locationId={detail.location.id} />}
              {tab === "gonderiler" && <PostsTab locationId={detail.location.id} />}
            </>
          ) : null}
        </ScrollView>
      )}
    </>
  );
}
