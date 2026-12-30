import { useFocusEffect, useIsFocused } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { BackHandler, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn, FadeInDown, ReduceMotion, useAnimatedReaction, useAnimatedRef, useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { OnboardingArt } from "@/components/onboarding-art";
import { PressableScale } from "@/components/pressable-scale";
import { Button } from "@/components/ui";
import type { OnboardingScene } from "@/mascot/onboarding-scene";
import { holdForSwipe, releaseHold } from "@/mascot/stage";
import { useForeground, useLiveReducedMotion } from "@/mascot/use-motion";
import { duration } from "@/motion";
import { useOnboarding } from "@/onboarding/provider";
import { colors, radius, shadows, sizes, spacing, type } from "@/theme";

const PAGES: { scene: OnboardingScene; title: string; text: string; art: string }[] = [
  { scene: "create", title: "Turn notes into cards.", text: "Type or paste your notes and keep every card in its topic.", art: "Abii watching flashcards drop onto a study desk, then clapping" },
  { scene: "review", title: "Review at the right time.", text: "Abii shows you which flashcards are due today.", art: "Abii dozing at a picnic table, waking to an alarm clock and turning over a flashcard" },
  { scene: "grow", title: "Watch yourself grow.", text: "Keep your study streak and earn badges as you learn.", art: "Abii looking along a row of medals, jumping for joy, then winking and waving" },
];
/** Room kept under the art for the heading, text, dots and button. */
const UNDER_ART = 330;

export default function OnboardingScreen() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduced = useLiveReducedMotion();
  const foreground = useForeground();
  const focused = useIsFocused();
  // Leaving is only setting the flag: the route guard then shows Welcome, with no way back here.
  const { finish } = useOnboarding();
  const [page, setPage] = useState(0);
  const scroll = useAnimatedRef<Animated.ScrollView>();
  const scrollX = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollX.set(event.contentOffset.x);
  });
  useAnimatedReaction(
    () => Math.round(scrollX.get() / width),
    (next, previous) => {
      if (next !== previous) scheduleOnRN(setPage, Math.min(PAGES.length - 1, Math.max(0, next)));
    },
    [width],
  );

  // Where Next and Back are heading, so two quick presses move two pages.
  const target = useRef(0);
  const go = useCallback((next: number) => {
    target.current = next;
    scroll.current?.scrollTo({ x: next * width, animated: !reduced });
  }, [scroll, width, reduced]);

  useFocusEffect(useCallback(() => {
    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      if (target.current === 0) return false;
      go(target.current - 1);
      return true;
    });
    return () => listener.remove();
  }, [go]));

  // Parts arrive one after another. Reduced motion keeps the fade and drops the movement.
  const enter = (delay: number) => (reduced ? FadeIn : FadeInDown).duration(duration.screenIn).delay(delay).reduceMotion(ReduceMotion.Never);
  const artHeight = Math.min((width * 520) / 390, Math.max(220, height - UNDER_ART - insets.bottom));
  const last = page === PAGES.length - 1;

  return (
    <View style={styles.screen}>
      <Animated.ScrollView
        ref={scroll}
        horizontal
        pagingEnabled
        bounces={false}
        overScrollMode="never"
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={onScroll}
        onScrollBeginDrag={holdForSwipe}
        onMomentumScrollEnd={(event) => { releaseHold(); target.current = Math.round(event.nativeEvent.contentOffset.x / width); }}
        entering={FadeIn.duration(duration.screenIn).reduceMotion(ReduceMotion.Never)}
      >
        {PAGES.map((item, index) => (
          <View key={item.scene} style={{ width }} accessibilityElementsHidden={index !== page} importantForAccessibility={index === page ? "auto" : "no-hide-descendants"}>
            <OnboardingArt scene={item.scene} label={item.art} width={width} height={artHeight} playing={index === page && focused && foreground} reduced={reduced} index={index} scrollX={scrollX} />
            <View style={styles.sheet}>
              <ScrollView contentContainerStyle={styles.copy}>
                <Animated.View entering={enter(120)}>
                  <Text style={styles.title} accessibilityRole="header">{item.title}</Text>
                </Animated.View>
                <Animated.View entering={enter(180)}>
                  <Text style={[type.muted, styles.text]}>{item.text}</Text>
                </Animated.View>
              </ScrollView>
            </View>
          </View>
        ))}
      </Animated.ScrollView>

      <Animated.View style={[styles.footer, { paddingBottom: insets.bottom + spacing.lg }]} entering={enter(240)}>
        <View style={styles.dots} accessible accessibilityLabel={`Step ${page + 1} of ${PAGES.length}`}>
          {PAGES.map((item, index) => <View key={item.scene} style={[styles.dot, index === page && styles.dotOn]} />)}
        </View>
        <Button label={last ? "Continue" : "Next"} onPress={() => (last ? finish() : go(page + 1))} />
      </Animated.View>

      <PressableScale style={[styles.skip, { top: insets.top + spacing.sm }]} accessibilityRole="button" accessibilityLabel="Skip the introduction" onPress={finish}>
        <Text style={styles.skipText}>Skip</Text>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  sheet: { flex: 1, marginTop: -spacing.xl, backgroundColor: colors.background, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet },
  copy: { flexGrow: 1, alignItems: "center", justifyContent: "center", gap: spacing.md, paddingHorizontal: spacing.xl, paddingVertical: spacing.lg },
  title: { ...type.display, fontSize: 30, lineHeight: 35, textAlign: "center", maxWidth: 300 },
  text: { textAlign: "center", fontSize: 16, lineHeight: 25, maxWidth: 290 },
  footer: { paddingHorizontal: spacing.xl, gap: spacing.lg },
  dots: { flexDirection: "row", justifyContent: "center", gap: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: radius.pill, backgroundColor: colors.border },
  dotOn: { width: 24, backgroundColor: colors.primary },
  skip: { position: "absolute", right: spacing.lg, minWidth: 72, height: sizes.touch, paddingHorizontal: spacing.lg, borderRadius: radius.pill, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", ...shadows.card },
  skipText: { ...type.label, color: colors.onBlush },
});
