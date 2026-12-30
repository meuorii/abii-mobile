import { router } from "expo-router";
import { useEffect, useRef } from "react";
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn, FadeInDown, ReduceMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSession } from "@/auth/session";
import { Button } from "@/components/ui";
import { WelcomeArt } from "@/components/welcome-art";
import { useLiveReducedMotion } from "@/mascot/use-motion";
import { duration } from "@/motion";
import { colors, fonts, radius, spacing, type } from "@/theme";
import { holdForScroll } from "@/mascot/stage";

export default function WelcomeScreen() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduced = useLiveReducedMotion();
  const { state } = useSession();
  const notice = state.status === "signedOut" ? state.notice : undefined;
  // A lost login goes straight to the sign-in screen, once. Back still returns here.
  const sent = useRef(false);
  useEffect(() => {
    if (!notice || sent.current) return;
    sent.current = true;
    router.push("/login");
  }, [notice]);
  // Parts arrive one after another. Reduced motion keeps the fade and drops the movement.
  const enter = (delay: number) => (reduced ? FadeIn : FadeInDown).duration(duration.screenIn).delay(delay).reduceMotion(ReduceMotion.Never);
  // The scene keeps the mockup's 390x520 shape and gives way to the text on short screens.
  const art = Math.min((width * 520) / 390, Math.max(240, height - 340 - insets.bottom));
  return (
    <View style={styles.screen}>
      <Animated.View entering={FadeIn.duration(duration.screenIn).reduceMotion(ReduceMotion.Never)}>
        <WelcomeArt height={art} />
      </Animated.View>
      <Animated.View style={styles.sheet} entering={enter(80)}>
        <ScrollView onScroll={holdForScroll} scrollEventThrottle={100} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.lg }]}>
          <View style={styles.copy}>
            <Animated.Text style={styles.wordmark} entering={enter(160)}>
              abii.
            </Animated.Text>
            <Animated.View entering={enter(220)}>
              <Text style={[type.display, styles.center]} accessibilityRole="header">
                Learn a little.{"\n"}
                <Text style={styles.accent}>Remember a lot.</Text>
              </Text>
            </Animated.View>
            <Animated.View entering={enter(280)}>
              <Text style={[type.muted, styles.description]}>Make flashcards and review them when they are due.</Text>
            </Animated.View>
          </View>
          <Animated.View style={styles.actions} entering={enter(340)}>
            <Button label="Get started" onPress={() => router.push("/register")} />
            <Button label="I already have an account" variant="ghost" onPress={() => router.push("/login")} />
          </Animated.View>
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  sheet: { flex: 1, marginTop: -spacing.xl, backgroundColor: colors.background, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet },
  content: { flexGrow: 1, paddingHorizontal: spacing.xl, paddingTop: spacing.xl },
  copy: { flexGrow: 1, alignItems: "center", justifyContent: "center", gap: 14, paddingBottom: spacing.md },
  wordmark: { fontFamily: fonts.wordmark, fontSize: 32, color: colors.primaryActive },
  center: { textAlign: "center" },
  accent: { color: colors.primaryActive },
  description: { textAlign: "center", fontSize: 16, lineHeight: 25, maxWidth: 290 },
  actions: { gap: spacing.xs },
});
