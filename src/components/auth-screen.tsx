import { Children, useEffect, useState, type ReactNode } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SKY, type SceneKind } from "@/mascot/auth-scene";
import { useLiveReducedMotion } from "@/mascot/use-motion";
import { cssEaseOut, duration } from "@/motion";
import { colors, fonts, radius, sizes, spacing, type } from "@/theme";
import { Arrive, type AuthMotion } from "./auth-motion";
import { AuthSceneArt, type ReactionEvent } from "./auth-scene-art";
import { PressableScale } from "./pressable-scale";
import { holdForScroll } from "@/mascot/stage";

/** Only open or closed: the sheet itself is moved by KeyboardAvoidingView. */
function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow", () => setOpen(true));
    const hide = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide", () => setOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return open;
}

type Props = {
  /** From useAuthMotion, so the screen can play its way out before navigating. */
  motion: AuthMotion;
  scene: SceneKind;
  /** Abii closes its eyes, for a hidden password being typed. */
  hidden?: boolean;
  reaction?: ReactionEvent | null;
  eyebrow: string;
  title: string;
  description: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
};

export function AuthScreen({ motion, scene, hidden, reaction, eyebrow, title, description, children, footer }: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduced = useLiveReducedMotion();
  const keyboard = useKeyboardOpen();
  // 390x280 as in the mockups. With the keyboard open only the head and shoulders stay.
  const full = Math.min((width * 280) / 390, height * 0.34);
  const art = keyboard ? Math.min(full, 180) : full;
  return (
    <KeyboardAvoidingView style={styles.screen} behavior="padding">
      <Animated.View
        style={{ height: insets.top + art, paddingTop: insets.top, backgroundColor: SKY[scene], overflow: "hidden", transitionProperty: "height", transitionDuration: reduced ? 0 : duration.sheet, transitionTimingFunction: cssEaseOut }}
      >
        <Arrive motion={motion} order={0} kind="art" style={styles.art}>
          <AuthSceneArt kind={scene} hidden={hidden} reaction={reaction} />
        </Arrive>
      </Animated.View>
      <Arrive motion={motion} order={1} kind="sheet" style={styles.sheet}>
        <ScrollView onScroll={holdForScroll} scrollEventThrottle={100} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.md }]} keyboardShouldPersistTaps="handled">
          <Arrive motion={motion} order={2} style={styles.heading}>
            <Text style={type.eyebrow}>{eyebrow}</Text>
            <Text style={styles.title} accessibilityRole="header">{title}</Text>
            <Text style={type.muted}>{description}</Text>
          </Arrive>
          {Children.toArray(children).map((child, index) => (
            // Keys come from each child's place, so a field is never remounted when an error appears.
            <Arrive key={(child as { key?: string }).key ?? index} motion={motion} order={3 + index}>{child}</Arrive>
          ))}
          {footer ? <Arrive motion={motion} order={6} style={styles.footer}>{footer}</Arrive> : null}
        </ScrollView>
      </Arrive>
    </KeyboardAvoidingView>
  );
}

export function TextLink({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <PressableScale accessibilityRole="link" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={[styles.link, disabled && styles.disabled]}>
      <Text style={[type.label, styles.linkText]}>{label}</Text>
    </PressableScale>
  );
}

/** "New to Abii?  Create an account" */
export function FooterPrompt({ question, label, onPress }: { question: string; label: string; onPress: () => void }) {
  return (
    <View style={styles.prompt}>
      <Text style={type.muted}>{question}</Text>
      <TextLink label={label} onPress={onPress} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  sheet: { flex: 1, marginTop: -20, backgroundColor: colors.background, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, overflow: "hidden" },
  content: { flexGrow: 1, paddingHorizontal: spacing.xl, paddingTop: spacing.xl, gap: spacing.md },
  heading: { gap: 6 },
  title: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 31, color: colors.foreground },
  art: { flex: 1 },
  footer: { marginTop: "auto" },
  link: { minHeight: sizes.touch, paddingHorizontal: spacing.xs, alignItems: "center", justifyContent: "center" },
  linkText: { color: colors.onBlush, textAlign: "center" },
  disabled: { opacity: 0.5 },
  prompt: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "center" },
});
