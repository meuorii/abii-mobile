import type { ReactNode } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { appear } from "@/motion";
import { colors, radius, shadows, sizes, spacing, type } from "@/theme";
import { Icon, type IconName } from "./icon";
import { PressableScale } from "./pressable-scale";

export function Screen({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView style={styles.screen} edges={["bottom", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">{children}</ScrollView>
    </SafeAreaView>
  );
}

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger";

const BUTTON: Record<Variant, { background: string; pressed: string; text: string }> = {
  primary: { background: colors.primary, pressed: colors.primaryActive, text: colors.primaryForeground },
  secondary: { background: colors.secondarySurface, pressed: colors.surfaceHover, text: colors.onBlush },
  outline: { background: colors.surface, pressed: colors.surfaceHover, text: colors.onBlush },
  ghost: { background: "transparent", pressed: colors.secondarySurface, text: colors.onBlush },
  danger: { background: colors.errorText, pressed: colors.foreground, text: colors.primaryForeground },
};

export function Button({ label, onPress, busy = false, disabled = false, variant = "primary", icon }: { icon?: IconName; label: string; onPress: () => void; busy?: boolean; disabled?: boolean; variant?: Variant }) {
  const look = BUTTON[variant];
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ disabled: busy || disabled, busy }}
      disabled={busy || disabled}
      onPress={onPress}
      style={[styles.button, { backgroundColor: look.background }, variant === "outline" && shadows.card, (busy || disabled) && styles.disabled]}
      pressedStyle={{ backgroundColor: look.pressed }}
    >
      {busy ? <ActivityIndicator color={look.text} /> : (
        <View style={styles.buttonRow}>
          {icon ? <Icon name={icon} size={18} color={look.text} /> : null}
          <Text style={[type.label, styles.buttonText, { color: look.text }]}>{label}</Text>
        </View>
      )}
    </PressableScale>
  );
}

export function IconButton({ icon, label, onPress, variant = "outline" }: { icon: IconName; label: string; onPress: () => void; variant?: "primary" | "secondary" | "outline" }) {
  const look = BUTTON[variant];
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={[styles.iconButton, { backgroundColor: look.background }, variant === "outline" && shadows.card]}
      pressedStyle={{ backgroundColor: look.pressed }}
    >
      <Icon name={icon} size={20} color={look.text} />
    </PressableScale>
  );
}

const NOTICE = {
  success: { background: colors.successBg, color: colors.successText, prefix: "Success: " },
  error: { background: colors.errorBg, color: colors.errorText, prefix: "Error: " },
  info: { background: colors.secondarySurface, color: colors.foreground, prefix: "" },
};

export function Notice({ tone, children }: { tone: keyof typeof NOTICE; children: string }) {
  const look = NOTICE[tone];
  return (
    <Animated.View entering={appear} style={[styles.notice, { backgroundColor: look.background }]} accessibilityLiveRegion="polite">
      <Text style={[type.label, { color: look.color }]}>
        {look.prefix}{children}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, gap: spacing.md },
  button: { minHeight: sizes.control, borderRadius: radius.control, alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.lg },
  buttonRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm },
  buttonText: { flexShrink: 1,  fontSize: 16, textAlign: "center" },
  iconButton: { width: sizes.control, height: sizes.control, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  disabled: { opacity: 0.5 },
  notice: { borderRadius: radius.control, padding: spacing.md },
});
