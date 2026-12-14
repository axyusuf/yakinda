import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle } from "react-native";
import { C, R } from "./theme";

export function Screen({ children }: { children: ReactNode }) {
  return <View style={s.screen}>{children}</View>;
}

export function Card({ children, style, tone = "plain" }: { children: ReactNode; style?: ViewStyle; tone?: "plain" | "soft" | "dark" }) {
  return <View style={[s.card, tone === "soft" && s.cardSoft, tone === "dark" && s.cardDark, style]}>{children}</View>;
}

export function H1({ children }: { children: ReactNode }) {
  return <Text style={s.h1}>{children}</Text>;
}

export function H2({ children }: { children: ReactNode }) {
  return <Text style={s.h2}>{children}</Text>;
}

export function Muted({ children, style }: { children: ReactNode; style?: object }) {
  return <Text style={[s.muted, style]}>{children}</Text>;
}

type BtnVariant = "primary" | "secondary" | "ghost" | "danger";

export function Button({
  title,
  onPress,
  variant = "primary",
  busy,
  disabled,
  small,
  testID,
}: {
  title: string;
  onPress: () => void;
  variant?: BtnVariant;
  busy?: boolean;
  disabled?: boolean;
  small?: boolean;
  testID?: string;
}) {
  const off = disabled || busy;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy }}
      onPress={off ? undefined : onPress}
      style={({ pressed }) => [s.btn, small && s.btnSmall, s[`btn_${variant}`], off && s.btnOff, pressed && !off && s.btnPressed]}
    >
      {busy ? <ActivityIndicator size="small" color={variant === "primary" ? C.white : C.ink} style={{ marginRight: 6 }} /> : null}
      <Text style={[s.btnText, small && s.btnTextSmall, s[`btnText_${variant}`]]}>{title}</Text>
    </Pressable>
  );
}

export function Field({ label, hint, ...p }: TextInputProps & { label: string; hint?: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput placeholderTextColor="#9AA7B4" {...p} accessibilityLabel={label} style={[s.input, p.multiline && s.inputMulti, p.style]} />
      {hint ? <Muted style={{ fontSize: 12 }}>{hint}</Muted> : null}
    </View>
  );
}

export function Badge({ children, tone = "gray" }: { children: ReactNode; tone?: "gray" | "green" | "amber" | "red" }) {
  const t = { gray: [C.canvas, C.muted], green: [C.brandSoft, C.brandDark], amber: [C.amberSoft, "#8A5A00"], red: [C.dangerSoft, C.danger] }[tone];
  return (
    <View style={[s.badge, { backgroundColor: t[0] }]}>
      <Text style={[s.badgeText, { color: t[1] }]}>{children}</Text>
    </View>
  );
}

export function Stat({ label, value, help }: { label: string; value: string | number; help?: string }) {
  return (
    <Card style={{ flex: 1, padding: 12 }}>
      <Text style={s.statLabel}>{label}</Text>
      <Text style={s.statValue}>{value}</Text>
      {help ? <Muted style={{ fontSize: 11 }}>{help}</Muted> : null}
    </Card>
  );
}

export function ErrorText({ children }: { children?: string }) {
  if (!children) return null;
  return (
    <View accessibilityRole="alert" style={s.err}>
      <Text style={{ color: C.danger, fontSize: 14 }}>{children}</Text>
    </View>
  );
}

export function Loading() {
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 32 }}>
      <ActivityIndicator color={C.brand} />
    </View>
  );
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <View style={s.seg} accessibilityRole="tablist">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onChange(o.value)} style={[s.segItem, on && s.segOn]}>
            <Text style={[s.segText, on && s.segTextOn]} numberOfLines={1}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.canvas },
  card: { backgroundColor: C.white, borderRadius: R.card, borderWidth: 1, borderColor: C.line, padding: 16 },
  cardSoft: { backgroundColor: C.brandSoft, borderColor: "#BFE7D3" },
  cardDark: { backgroundColor: C.ink, borderColor: C.ink },
  h1: { fontSize: 24, fontWeight: "800", color: C.ink, letterSpacing: -0.4 },
  h2: { fontSize: 17, fontWeight: "700", color: C.ink },
  muted: { fontSize: 14, color: C.muted, lineHeight: 20 },
  label: { fontSize: 14, fontWeight: "600", color: C.ink },
  input: { borderWidth: 1, borderColor: C.line, borderRadius: R.field, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: C.ink, backgroundColor: C.white },
  inputMulti: { minHeight: 110, textAlignVertical: "top" },
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", borderRadius: R.field, paddingHorizontal: 16, minHeight: 48 },
  btnSmall: { minHeight: 38, paddingHorizontal: 12, borderRadius: 10 },
  btn_primary: { backgroundColor: C.brand },
  btn_secondary: { backgroundColor: C.white, borderWidth: 1, borderColor: C.line },
  btn_ghost: { backgroundColor: "transparent" },
  btn_danger: { backgroundColor: C.white, borderWidth: 1, borderColor: "#F3C5C5" },
  btnOff: { opacity: 0.5 },
  btnPressed: { opacity: 0.85 },
  btnText: { fontSize: 16, fontWeight: "700" },
  btnTextSmall: { fontSize: 14 },
  btnText_primary: { color: C.white },
  btnText_secondary: { color: C.ink },
  btnText_ghost: { color: C.ink },
  btnText_danger: { color: C.danger },
  badge: { borderRadius: R.pill, paddingHorizontal: 10, paddingVertical: 3, alignSelf: "flex-start" },
  badgeText: { fontSize: 12, fontWeight: "700" },
  statLabel: { fontSize: 11, fontWeight: "600", color: C.muted, letterSpacing: 0.4, textTransform: "uppercase" },
  statValue: { fontSize: 24, fontWeight: "800", color: C.ink, marginTop: 4, fontVariant: ["tabular-nums"] },
  err: { backgroundColor: C.dangerSoft, borderRadius: 10, padding: 12 },
  seg: { flexDirection: "row", backgroundColor: "#E9EDF1", borderRadius: 12, padding: 3 },
  segItem: { flex: 1, alignItems: "center", paddingVertical: 9, borderRadius: 10 },
  segOn: { backgroundColor: C.white, shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  segText: { fontSize: 14, fontWeight: "600", color: C.muted },
  segTextOn: { color: C.ink },
});
