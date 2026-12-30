import { createContext, use, useCallback, useEffect, useState, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown, FadeOutDown, ReduceMotion, useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AbiiMascot, CROP } from "@/mascot/abii-mascot";
import { duration } from "@/motion";
import { colors, radius, spacing, type } from "@/theme";
import { Icon } from "./icon";
import { PressableScale } from "./pressable-scale";

type Tone = "success" | "warning" | "info" | "error";
type ToastData = { id: number; tone: Tone; message: string };

const LOOK: Record<Tone, { label: string; background: string; text: string; ms: number }> = {
  success: { label: "Success", background: colors.successBg, text: colors.successText, ms: 4500 },
  info: { label: "Info", background: colors.surfaceHover, text: colors.foreground, ms: 5000 },
  warning: { label: "Warning", background: colors.warningBg, text: colors.warningText, ms: 6000 },
  error: { label: "Error", background: colors.errorBg, text: colors.errorText, ms: 7000 },
};

const ToastContext = createContext<((tone: Tone, message: string) => void) | null>(null);

const enter = FadeInDown.duration(duration.toastIn).reduceMotion(ReduceMotion.System);
const exit = FadeOutDown.duration(duration.toastOut).reduceMotion(ReduceMotion.System);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastData | null>(null);
  const show = useCallback((tone: Tone, message: string) => setToast((old) => ({ id: (old?.id ?? 0) + 1, tone, message })), []);
  const close = useCallback(() => setToast(null), []);
  return (
    <ToastContext value={show}>
      {children}
      {toast ? <ToastCard key={toast.id} toast={toast} onClose={close} /> : null}
    </ToastContext>
  );
}

export function useToast() {
  const show = use(ToastContext);
  if (!show) throw new Error("useToast must be used inside ToastProvider.");
  return show;
}

function ToastCard({ toast, onClose }: { toast: ToastData; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const look = LOOK[toast.tone];
  useEffect(() => {
    const timer = setTimeout(onClose, look.ms);
    return () => clearTimeout(timer);
  }, [look.ms, onClose]);
  return (
    <Animated.View entering={enter} exiting={exit} style={[styles.toast, { backgroundColor: look.background, bottom: insets.bottom + 96 }]} accessibilityLiveRegion="polite">
      {/* The card cuts Abii at three-quarter body, so it never floats. */}
      <View style={styles.abii}>
        <View style={styles.mascot}><AbiiMascot mood={`toast-${toast.tone}`} size={80} viewBox={CROP.feedback} settle /></View>
      </View>
      <View style={styles.text}>
        <Text style={[type.label, { color: look.text }]}>{look.label}</Text>
        <Text style={[type.body, { color: look.text }]}>{toast.message}</Text>
      </View>
      <PressableScale accessibilityRole="button" accessibilityLabel="Dismiss message" onPress={onClose} style={styles.dismiss}>
        <Icon name="close" size={18} color={look.text} />
      </PressableScale>
      {reduced ? null : (
        <Animated.View style={[styles.progress, { backgroundColor: look.text, animationName: { from: { width: "100%" }, to: { width: "0%" } }, animationDuration: look.ms, animationTimingFunction: "linear", animationFillMode: "forwards" }]} />
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: { position: "absolute", left: spacing.lg, right: spacing.lg, borderRadius: radius.select, overflow: "hidden", flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: 80, paddingRight: spacing.xs, boxShadow: "0 8px 24px rgba(48,38,43,0.07)" },
  abii: { width: 76, alignSelf: "stretch", justifyContent: "flex-end", overflow: "hidden" },
  mascot: { marginBottom: -8, marginLeft: -2 },
  text: { flex: 1, paddingVertical: spacing.md },
  dismiss: { width: 48, height: 48, alignItems: "center", justifyContent: "center", borderRadius: radius.pill },
  progress: { position: "absolute", left: 0, bottom: 0, height: 3, opacity: 0.35 },
});
