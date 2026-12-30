// How the account screens arrive and leave. Arriving follows the splash and Welcome; leaving lifts Abii away like the splash.
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { Keyboard, type StyleProp, type ViewStyle } from "react-native";
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import { useLiveReducedMotion } from "@/mascot/use-motion";
import { duration } from "@/motion";

const PARTS = 6;
const TOTAL = duration.screenIn + duration.authStagger * PARTS;
// Reduced motion keeps the fades, so the timing itself always runs.
const timing = (ms: number) => ({ duration: ms, easing: Easing.linear, reduceMotion: ReduceMotion.Never });

export type AuthMotion = {
  enter: SharedValue<number>;
  out: SharedValue<number>;
  reduced: boolean;
  /** Plays the way out, then navigates. Extra taps while leaving are ignored. */
  leave: (go: () => void) => void;
};

export function useAuthMotion(): AuthMotion {
  const enter = useSharedValue(0);
  const out = useSharedValue(0);
  const reduced = useLiveReducedMotion();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Runs again when the person comes back, so a screen they left does not stay invisible.
  useFocusEffect(
    useCallback(() => {
      timer.current = null;
      out.set(0);
      enter.set(0);
      enter.set(withTiming(1, timing(TOTAL)));
    }, [enter, out]),
  );

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const leave = useCallback((go: () => void) => {
    if (timer.current) return;
    Keyboard.dismiss();
    out.set(withTiming(1, timing(duration.authOut)));
    timer.current = setTimeout(go, duration.authOut);
  }, [out]);

  return { enter, out, reduced, leave };
}

type Kind = "art" | "sheet" | "part";

/** `order` staggers the arrival: 0 comes first. */
export function Arrive({ motion, order, kind = "part", style, children }: { motion: AuthMotion; order: number; kind?: Kind; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const { enter, out, reduced } = motion;
  const animated = useAnimatedStyle(() => {
    const local = Math.min(1, Math.max(0, (enter.value * TOTAL - Math.min(order, PARTS) * duration.authStagger) / duration.screenIn));
    const shown = 1 - (1 - local) ** 3;
    const gone = out.value ** 2;
    const opacity = shown * (1 - gone);
    if (reduced) return { opacity };
    const hidden = 1 - shown;
    // The splash head: grows into place, then lifts away larger.
    if (kind === "art") return { opacity, transform: [{ translateY: 12 * hidden - 48 * gone }, { scale: 1 - 0.15 * hidden + 0.12 * gone }] };
    if (kind === "sheet") return { opacity: 1 - gone, transform: [{ translateY: 48 * hidden + 56 * gone }] };
    return { opacity, transform: [{ translateY: 16 * hidden }] };
  });
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}
