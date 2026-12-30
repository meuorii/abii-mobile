// The arrival of a screen, built like the auth motion: only opacity and transform, driven on the UI thread.
// A block arrives when it scrolls into view, and arrives again each time the person comes back to the screen.
import { useFocusEffect } from "expo-router";
import { Children, createContext, isValidElement, useCallback, useContext, useEffect, useRef, useState, type ComponentRef, type ReactNode } from "react";
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent, StyleProp, ViewStyle } from "react-native";
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { transitionLeft } from "@/mascot/stage";
import { useLiveReducedMotion } from "@/mascot/use-motion";
import { appear, duration, easeOut, glide, RISE, SEEN } from "@/motion";
import { isSeen, type View } from "@/visibility";

type Block = { check: () => void; reset: () => void };

function createScreen() {
  const blocks = new Set<Block>();
  let focused = false;
  let batch = 0;
  let scrolled = false;
  const seen = new Set<string>();
  const view: View = { height: 0, content: 0, offset: 0, cover: 0 };
  let queued: ReturnType<typeof setTimeout> | undefined;
  const check = () => { if (focused) blocks.forEach((block) => block.check()); };
  /** One check for everything that was just laid out, after the scroll area knows its new size. */
  const queue = () => { queued ??= setTimeout(() => { queued = undefined; check(); }, 32); };
  return {
    check,
    queue,
    sees: (top: number, height: number) => isSeen({ top, height }, view, SEEN),
    measure(part: Partial<View>) { Object.assign(view, part); queue(); },
    /** List rows that have already arrived during this visit. */
    seen,
    scrolled: () => scrolled,
    scroll(offset: number) { view.offset = offset; scrolled = true; check(); },
    add(block: Block) {
      blocks.add(block);
      return () => { blocks.delete(block); };
    },
    focus(value: boolean) { focused = value; },
    /** The list was swapped for another, so its rows arrive as new ones. */
    fresh() { seen.clear(); scrolled = false; },
    reset() { seen.clear(); scrolled = false; blocks.forEach((block) => block.reset()); },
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

/** Around a scrolling screen. Give its ScrollView the props from `scrollReport`. */
export function useEntrance() {
  const [screen] = useState(createScreen);
  const leaving = useRef<ReturnType<typeof setTimeout>>(undefined);

  useFocusEffect(
    useCallback(() => {
      clearTimeout(leaving.current);
      let timers: ReturnType<typeof setTimeout>[] = [];
      // One tick later, so the screen change is already noted.
      const start = setTimeout(() => {
        // Nothing arrives while the screen is still moving in, or it would not be seen.
        const wait = transitionLeft(duration.settle);
        timers = [
          setTimeout(() => { screen.focus(true); screen.check(); }, wait),
          // A tab that was away may need a moment before it can be measured.
          ...[100, 300].map((later) => setTimeout(screen.check, wait + later)),
        ];
      }, 0);
      return () => {
        clearTimeout(start);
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

/** For the screen's ScrollView or list. `cover` is what sits over its bottom edge. */
export function scrollReport(screen: Screen, cover: number) {
  const moved = (event: NativeSyntheticEvent<NativeScrollEvent>) => screen.scroll(event.nativeEvent.contentOffset.y);
  return {
    onLayout: (event: LayoutChangeEvent) => screen.measure({ height: event.nativeEvent.layout.height, cover }),
    onContentSizeChange: (_width: number, content: number) => screen.measure({ content }),
    onScroll: moved,
    // A fast fling can end between two scroll events.
    onScrollEndDrag: moved,
    onMomentumScrollEnd: moved,
    scrollEventThrottle: 32,
  };
}

/** One block of a screen. Outside a screen with an entrance it is simply shown. */
export function Rise({ style, children }: { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const screen = useContext(ScreenContext);
  const reduced = useLiveReducedMotion();
  const view = useRef<ComponentRef<typeof Animated.View>>(null);
  const revealed = useRef(false);
  const shown = useSharedValue(screen ? 0 : 1);

  const check = useCallback(() => {
    if (!screen || revealed.current) return;
    view.current?.measureInWindow((_x, y, _width, blockHeight) => {
      if (revealed.current || !screen.sees(y, blockHeight)) return;
      revealed.current = true;
      const timing = { duration: duration.entrance, easing: easeOut, reduceMotion: ReduceMotion.Never };
      shown.set(withDelay(screen.nextDelay(), withTiming(1, timing), ReduceMotion.Never));
    });
  }, [screen, shown]);

  useEffect(() => screen?.add({ check, reset: () => { revealed.current = false; shown.set(0); } }), [screen, check, shown]);

  const animated = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [{ translateY: reduced ? 0 : RISE.distance * (1 - shown.value) }],
  }), [reduced]);
  return <Animated.View ref={view} onLayout={screen?.queue} style={[style, animated]}>{children}</Animated.View>;
}

const ROW = { stagger: 60, steps: 6, duration: 320, lift: 24, scrollLift: 14 } as const;

/**
 * One row of a list. The first ones rise one after another; rows reached by scrolling rise a little, without waiting.
 * A row the list built again keeps showing, so it does not replay.
 */
export function ListRise({ id, index, glides = false, children }: { id: string; index: number; glides?: boolean; children: ReactNode }) {
  const screen = useContext(ScreenContext);
  const reduced = useLiveReducedMotion();
  const view = useRef<ComponentRef<typeof Animated.View>>(null);
  const done = !screen || screen.seen.has(id);
  const revealed = useRef(done);
  const shown = useSharedValue(done ? 1 : 0);
  const lift = useSharedValue(0);

  const check = useCallback(() => {
    if (!screen || revealed.current) return;
    view.current?.measureInWindow((_x, y, _width, rowHeight) => {
      if (revealed.current || !screen.sees(y, rowHeight)) return;
      revealed.current = true;
      screen.seen.add(id);
      const first = !screen.scrolled();
      lift.set(first ? ROW.lift : ROW.scrollLift);
      const timing = { duration: ROW.duration, easing: easeOut, reduceMotion: ReduceMotion.Never };
      shown.set(withDelay(first ? Math.min(index, ROW.steps - 1) * ROW.stagger : 0, withTiming(1, timing), ReduceMotion.Never));
    });
  }, [screen, id, index, shown, lift]);

  useEffect(() => screen?.add({ check, reset: () => { revealed.current = false; shown.set(0); } }), [screen, check, shown]);

  const animated = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [{ translateY: reduced ? 0 : lift.value * (1 - shown.value) }],
  }), [reduced]);
  const row = <Animated.View ref={view} onLayout={screen?.queue} style={animated}>{children}</Animated.View>;
  // The slide lives on an outer view, apart from the arrival's transform.
  return glides ? <Animated.View layout={glide}>{row}</Animated.View> : row;
}

/** A block that slides when what is above it opens or closes. Only inside `Stagger`, and never around a text field. */
export function Glide({ children }: { children: ReactNode }) {
  return <Animated.View layout={glide}>{children}</Animated.View>;
}

/** Content that fades in again when `id` changes, such as the list under a row of tabs. */
export function Swap({ id, style, children }: { id: string; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  return <Animated.View key={id} entering={appear} style={style}>{children}</Animated.View>;
}

/**
 * Makes each child its own `Rise` block. Hidden children take no room. Keep sheets outside:
 * a wrapper around nothing would still add a gap.
 */
export function Stagger({ children }: { children: ReactNode }) {
  return Children.toArray(children).map((child) => {
    if (!isValidElement<{ children?: ReactNode }>(child)) return child;
    if (child.type === ListRise || child.type === Swap) return child;
    if (child.type === Glide) return <Animated.View key={child.key} layout={glide}><Rise>{child.props.children}</Rise></Animated.View>;
    return <Rise key={child.key}>{child}</Rise>;
  });
}
