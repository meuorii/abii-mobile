// The arrival of a screen, built like the auth motion: only opacity and transform, driven on the UI thread.
// A block arrives when it scrolls into view, and arrives again each time the person comes back to the screen.
import { useFocusEffect } from "expo-router";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { useWindowDimensions, type StyleProp, type ViewStyle } from "react-native";
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { useLiveReducedMotion } from "@/mascot/use-motion";
import { duration, easeOut, RISE } from "@/motion";

type Block = { check: () => void; reset: () => void };

function createScreen() {
  const blocks = new Set<Block>();
  let focused = false;
  let batch = 0;
  return {
    add(block: Block) {
      blocks.add(block);
      return () => { blocks.delete(block); };
    },
    focus(value: boolean) { focused = value; },
    check() { if (focused) blocks.forEach((block) => block.check()); },
    reset() { blocks.forEach((block) => block.reset()); },
    /** Blocks that come into view together arrive one after another. */
    nextDelay() {
      if (batch === 0) setTimeout(() => { batch = 0; }, duration.stagger);
      return Math.min(batch++, RISE.maxSteps) * duration.stagger;
    },
  };
}

type Screen = ReturnType<typeof createScreen>;
const ScreenContext = createContext<Screen | null>(null);

export const useInEntrance = () => useContext(ScreenContext) !== null;

/** Around a scrolling screen. Call `check` when it scrolls or its content changes size. */
export function useEntrance() {
  const [screen] = useState(createScreen);
  const leaving = useRef<ReturnType<typeof setTimeout>>(undefined);

  useFocusEffect(
    useCallback(() => {
      clearTimeout(leaving.current);
      screen.focus(true);
      // A tab that was away may need a moment before it can be measured.
      const timers = [0, 100, 300].map((wait) => setTimeout(screen.check, wait));
      return () => {
        timers.forEach(clearTimeout);
        screen.focus(false);
        // Hide again only after the screen is out of sight, ready for the next visit.
        leaving.current = setTimeout(screen.reset, duration.resetAfterLeave);
      };
    }, [screen]),
  );
  useEffect(() => () => clearTimeout(leaving.current), []);

  return screen;
}

export const EntranceProvider = ScreenContext.Provider;

/** One block of a screen. Outside a screen with an entrance it is simply shown. */
export function Rise({ style, children }: { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const screen = useContext(ScreenContext);
  const reduced = useLiveReducedMotion();
  const { height } = useWindowDimensions();
  const view = useRef<ComponentRef<typeof Animated.View>>(null);
  const revealed = useRef(false);
  const shown = useSharedValue(screen ? 0 : 1);

  const check = useCallback(() => {
    if (!screen || revealed.current) return;
    view.current?.measureInWindow((_x, y, _width, blockHeight) => {
      if (revealed.current || !blockHeight || y > height - RISE.viewMargin) return;
      revealed.current = true;
      const timing = { duration: duration.entrance, easing: easeOut, reduceMotion: ReduceMotion.Never };
      shown.set(withDelay(screen.nextDelay(), withTiming(1, timing), ReduceMotion.Never));
    });
  }, [screen, height, shown]);

  useEffect(() => screen?.add({ check, reset: () => { revealed.current = false; shown.set(0); } }), [screen, check, shown]);

  const animated = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [{ translateY: reduced ? 0 : RISE.distance * (1 - shown.value) }],
  }), [reduced]);
  return <Animated.View ref={view} onLayout={check} style={[style, animated]}>{children}</Animated.View>;
}
