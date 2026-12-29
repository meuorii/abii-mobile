import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, fonts, radius, spacing, type } from "@/theme";

export function Screen({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView style={styles.screen} edges={["bottom", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">{children}</ScrollView>
    </SafeAreaView>
  );
}

export function Button({ label, onPress, busy = false, variant = "primary" }: { label: string; onPress: () => void; busy?: boolean; variant?: "primary" | "outline" }) {
  const outline = variant === "outline";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: busy, busy }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [styles.button, outline ? styles.outline : styles.primary, pressed && (outline ? styles.outlinePressed : styles.primaryPressed), busy && styles.disabled]}
    >
      {busy ? <ActivityIndicator color={outline ? colors.primary : colors.primaryForeground} /> : <Text style={[styles.buttonText, outline && styles.outlineText]}>{label}</Text>}
    </Pressable>
  );
}

export function Notice({ tone, children }: { tone: "success" | "error"; children: string }) {
  return (
    <View style={[styles.notice, { backgroundColor: tone === "success" ? colors.successBg : colors.errorBg }]} accessibilityLiveRegion="polite">
      <Text style={[type.label, { color: tone === "success" ? colors.successText : colors.errorText }]}>
        {tone === "success" ? "Success: " : "Error: "}{children}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md },
  button: { minHeight: 48, borderRadius: radius.control, alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.lg },
  primary: { backgroundColor: colors.primary },
  primaryPressed: { backgroundColor: colors.primaryActive },
  outline: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  outlinePressed: { backgroundColor: colors.secondarySurface },
  disabled: { opacity: 0.5 },
  buttonText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.primaryForeground },
  outlineText: { color: colors.primary },
  notice: { borderRadius: radius.control, padding: spacing.md },
});
