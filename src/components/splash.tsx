import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet } from "react-native";
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from "react-native-reanimated";
import { FrameSvg } from "@/mascot/frame-svg";
import { SPLASH_LOOP, SPLASH_STILL, splashFrame } from "@/mascot/splash-frame";
import { useClock, useForeground, useLiveReducedMotion } from "@/mascot/use-motion";
import { duration, easeOut, SPLASH_MIN_MS } from "@/motion";
import { timed } from "@/perf";
import { colors } from "@/theme";

type Props = {
  /** The app has finished loading what it needs. */
  ready: boolean;
  /** Play the whole loop before leaving. Off for a short reload such as Retry. */
  wholeLoop: boolean;
  /** The exit animation is starting, so the next screen can be drawn underneath. */
  onLeave: () => void;
  onDone: () => void;
};

export function Splash({ ready, wholeLoop, onLeave, onDone }: Props) {
  const reduced = useLiveReducedMotion();
  const foreground = useForeground();
  const [seconds, setSeconds] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const loops = useRef(0);

  // Still loading at the end of a loop means one more loop. It only leaves from the neutral pose.
  const onFrame = useCallback(
    (value: number) => {
      const done = Math.floor(value / SPLASH_LOOP);
      if (wholeLoop && ready && done > loops.current) setLeaving(true);
      loops.current = done;
      setSeconds(value);
    },
    [ready, wholeLoop],
  );
  // Nothing scrolls under it, and it has to finish its loop.
  useClock(foreground && !reduced && !leaving, 24, onFrame, { steady: true });

  // Without a loop to wait for (reduced motion, or a short reload) a minimum time is enough.
  useEffect(() => {
    if (!ready || (wholeLoop && !reduced)) return;
    const timer = setTimeout(() => setLeaving(true), SPLASH_MIN_MS);
    return () => clearTimeout(timer);
  }, [ready, wholeLoop, reduced]);

  const entered = useSharedValue(0);
  const exit = useSharedValue(0);
  const cover = useSharedValue(1);
  useEffect(() => {
    // The fades also run with reduced motion; only the movement is dropped.
    entered.set(withTiming(1, { duration: duration.splashIn, easing: easeOut, reduceMotion: ReduceMotion.Never }));
  }, [entered]);

  useEffect(() => {
    if (!leaving) return;
    const never = ReduceMotion.Never;
    onLeave();
    // A small dip, then the head lifts off while the background fades.
    exit.set(
      withSequence(
        never,
        withTiming(-0.25, { duration: duration.splashOut * 0.3, easing: easeOut, reduceMotion: never }),
        withTiming(1, { duration: duration.splashOut * 0.7, easing: easeOut, reduceMotion: never }),
      ),
    );
    cover.set(withDelay(duration.splashOut * 0.4, withTiming(0, { duration: duration.splashOut * 0.6, reduceMotion: never }), never));
    const timer = setTimeout(onDone, duration.splashOut);
    return () => clearTimeout(timer);
  }, [leaving, onLeave, onDone, exit, cover]);

  const overlay = useAnimatedStyle(() => ({ opacity: cover.get() }));
  const head = useAnimatedStyle(() => {
    const out = exit.get();
    return {
      opacity: entered.get() * (1 - Math.max(0, out)),
      transform: reduced
        ? []
        : [
            { translateY: 12 * (1 - entered.get()) - 80 * out },
            { scale: (0.85 + 0.15 * entered.get()) * (1 + 0.2 * out) },
          ],
    };
  });

  return (
    <Animated.View style={[styles.screen, overlay]} pointerEvents={leaving ? "none" : "auto"} accessible accessibilityLabel="Abii is loading">
      <Animated.View style={head}>
        <FrameSvg xml={timed("splash", () => splashFrame(reduced ? SPLASH_STILL : leaving ? 0 : seconds))} perf={{ name: "splash", fps: 24 }} width={300} height={260} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center", backgroundColor: colors.secondarySurface },
});
