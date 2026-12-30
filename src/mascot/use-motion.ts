import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, AppState } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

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

/** Calls onFrame with the seconds played so far. Pausing keeps the position. */
export function useClock(running: boolean, fps: number, onFrame: (seconds: number) => void) {
  const callback = useRef(onFrame);
  const played = useRef(0);
  useEffect(() => {
    callback.current = onFrame;
  }, [onFrame]);
  useEffect(() => {
    if (!running) return;
    const step = 1000 / fps;
    let request = 0;
    let previous: number | null = null;
    let last = 0;
    const tick = (now: number) => {
      if (previous !== null) played.current += (now - previous) / 1000;
      previous = now;
      if (now - last >= step - 2) {
        last = now;
        callback.current(played.current);
      }
      request = requestAnimationFrame(tick);
    };
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [running, fps]);
}
