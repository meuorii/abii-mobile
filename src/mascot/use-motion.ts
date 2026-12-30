import { useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AccessibilityInfo, AppState } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { PERF, running as clocks } from "@/perf";
import { advance } from "./pacing";
import { cover, CoverDepth, governor, isHeld } from "./stage";

export function useLiveReducedMotion() {
  const [reduced, setReduced] = useState(useReducedMotion());
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduced);
    const listener = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced);
    return () => listener.remove();
  }, []);
  return reduced;
}

export function useForeground() {
  const [active, setActive] = useState(AppState.currentState !== "background");
  useEffect(() => {
    const listener = AppState.addEventListener("change", (next) => setActive(next === "active"));
    return () => listener.remove();
  }, []);
  return active;
}

type ClockOptions = {
  /** Keep moving during scrolls and transitions. */
  steady?: boolean;
  /** Milliseconds to shift the drawing times by, so neighbours do not all redraw together. */
  offset?: number;
};

/** Calls onFrame with the seconds played so far. Pausing keeps the position. */
export function useClock(running: boolean, fps: number, onFrame: (seconds: number) => void, { steady = false, offset = 0 }: ClockOptions = {}) {
  const callback = useRef(onFrame);
  const played = useRef(0);
  useEffect(() => {
    callback.current = onFrame;
  }, [onFrame]);
  const keepsMoving = useRef(steady);
  useEffect(() => {
    keepsMoving.current = steady;
  }, [steady]);
  // A sheet above this drawing hides it.
  const depth = useContext(CoverDepth);
  const covered = useSyncExternalStore(cover.subscribe, () => cover.count() > depth);
  const active = running && !covered;
  useEffect(() => {
    if (!active) return;
    if (PERF) clocks.count += 1;
    let request = 0;
    let previous: number | null = null;
    let last: number | null = null;
    const tick = (now: number) => {
      governor.sample(now);
      const held = !keepsMoving.current && isHeld();
      if (previous !== null) played.current = advance(played.current, now - previous, held);
      previous = now;
      // A slow phone gets fewer frames of the same movement.
      const step = 1000 / governor.rate(fps);
      last ??= now - step + offset;
      if (!held && now - last >= step - 2) {
        last = now;
        callback.current(played.current);
      }
      request = requestAnimationFrame(tick);
    };
    request = requestAnimationFrame(tick);
    return () => {
      if (PERF) clocks.count -= 1;
      cancelAnimationFrame(request);
    };
  }, [active, fps, offset]);
}
