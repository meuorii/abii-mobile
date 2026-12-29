import { useEffect, useState } from "react";
import { AccessibilityInfo, AppState } from "react-native";
import { SvgXml } from "react-native-svg";
import { ABII_CLIPS, abiiFrame } from "./abii-frames";

export type TestMood = "idle" | "welcome" | "correct";
export type FrameStats = { fps: number; buildMs: number };

// Still poses for reduced motion, matching the web.
const STILL_AT: Record<TestMood, number> = { idle: 0, welcome: 0, correct: 1 };
const FRAME_MS = 1000 / 30;
// Head to about three-quarter body, with room for the jump.
const VIEW_BOX = "130 30 1000 940";

const svg = (mood: TestMood, seconds: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VIEW_BOX}">${abiiFrame(mood, seconds)}</svg>`;

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduced);
    const listener = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced);
    return () => listener.remove();
  }, []);
  return reduced;
}

function useForeground() {
  const [active, setActive] = useState(AppState.currentState !== "background");
  useEffect(() => {
    const listener = AppState.addEventListener("change", (next) => setActive(next === "active"));
    return () => listener.remove();
  }, []);
  return active;
}

export function AbiiMascot({ mood, visible = true, size = 280, onStats }: { mood: TestMood; visible?: boolean; size?: number; onStats?: (stats: FrameStats) => void }) {
  const reduced = useReducedMotion();
  const foreground = useForeground();
  const [xml, setXml] = useState(() => svg(mood, 0));
  const running = visible && foreground && !reduced;

  useEffect(() => {
    if (!running) return;
    const { duration, loop } = ABII_CLIPS[mood];
    let request = 0;
    let start: number | null = null;
    let last = 0;
    let windowStart = 0;
    let frames = 0;
    let building = 0;

    const draw = (now: number) => {
      start ??= now;
      windowStart ||= now;
      const elapsed = (now - start) / 1000;
      // A play-once clip holds its last frame.
      if (!loop && elapsed >= duration) return;
      if (now - last >= FRAME_MS - 2) {
        last = now;
        const before = performance.now();
        setXml(svg(mood, elapsed % duration));
        building += performance.now() - before;
        frames += 1;
      }
      if (now - windowStart >= 1000) {
        onStats?.({ fps: Math.round((frames * 1000) / (now - windowStart)), buildMs: frames ? building / frames : 0 });
        windowStart = now;
        frames = 0;
        building = 0;
      }
      request = requestAnimationFrame(draw);
    };
    request = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(request);
  }, [mood, running, onStats]);

  const shown = reduced ? svg(mood, STILL_AT[mood]) : xml;

  return <SvgXml xml={shown} width={size} height={size * 0.94} accessible accessibilityLabel={`Abii mascot, ${mood}`} />;
}
