import { Text, View } from "react-native";
import { C } from "./theme";

/** Web logosunun eşi: koyu kare içinde 3×3 sıra noktası. */
export function LogoMark({ size = 40 }: { size?: number }) {
  const dot = size * 0.15;
  const gap = size * 0.07;
  return (
    <View
      style={{ width: size, height: size, borderRadius: size * 0.28, backgroundColor: C.ink, alignItems: "center", justifyContent: "center", gap }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {[0, 1, 2].map((r) => (
        <View key={r} style={{ flexDirection: "row", gap }}>
          {[0, 1, 2].map((c) => (
            <View
              key={c}
              style={{
                width: dot,
                height: dot,
                borderRadius: dot / 2,
                backgroundColor: r === 1 && c === 1 ? C.brand : r + c <= 2 ? "#34D399" : C.amber,
              }}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

export function Logo() {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <LogoMark />
      <Text style={{ fontSize: 24, fontWeight: "800", color: C.ink, letterSpacing: -0.5 }}>Yakında</Text>
    </View>
  );
}
