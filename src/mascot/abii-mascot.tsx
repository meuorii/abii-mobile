import { useCallback, useRef, useState } from "react";
import { View } from "react-native";
import { timed } from "@/perf";
import { ABII_CLIPS, abiiFrame, type AbiiMood } from "./abii-frames";
import { FrameSvg } from "./frame-svg";
import { loopTime } from "./pacing";
import { useClock, useForeground, useLiveReducedMotion } from "./use-motion";
import { useOnScreen } from "./use-on-screen";

// Still poses for reduced motion, matching the web.
const STILL_AT: Partial<Record<AbiiMood, number>> = {
  correct: 1, wrong: 0.8,
  "toast-success": 1.2, "toast-warning": 1, "toast-info": 1.8, "toast-error": 1.8,
  "state-empty": 3, "state-error": 1.5, "state-offline": 1.5,
};

/** Crops from the design skill: head to about three-quarter body. */
export const CROP = { hero: "130 40 1000 930", feedback: "130 30 1000 910" } as const;

export type FrameStats = { fps: number };

type Props = {
  onStats?: (stats: FrameStats) => void;
  mood?: AbiiMood;
  size?: number;
  viewBox?: string;
  visible?: boolean;
  /** Plays the gesture once, then keeps breathing and blinking. */
  settle?: boolean;
  /** Screen reader text. Leave empty when the mascot is decoration. */
  label?: string;
};

/** A new mood restarts from the first frame. */
export function AbiiMascot(props: Props) {
  return <Player key={props.mood ?? "idle"} {...props} />;
}

function Player({ mood = "idle", size = 144, viewBox = CROP.hero, visible = true, settle = false, label = "", onStats }: Props) {
  const count = useRef({ since: 0, frames: 0 });
  const reduced = useLiveReducedMotion();
  const foreground = useForeground();
  const [frame, setFrame] = useState(0);
  const { duration, loop } = ABII_CLIPS[mood];
  const done = !loop && !settle && frame >= duration;
  const wanted = visible && foreground && !reduced && !done;
  const [ref, onScreen] = useOnScreen(wanted, true);
  const running = wanted && onScreen;

  const draw = useCallback(
    (played: number) => {
      // A play-once clip holds its last frame.
      const seconds = settle ? played : loop ? loopTime(played, duration, 30) : Math.min(played, duration);
      setFrame(seconds);
      if (!onStats) return;
      const now = performance.now();
      const { since, frames } = count.current;
      if (!since || now - since > 2000) count.current = { since: now, frames: 0 };
      else if (now - since >= 1000) {
        onStats({ fps: Math.round((frames * 1000) / (now - since)) });
        count.current = { since: now, frames: 1 };
      } else count.current.frames += 1;
    },
    [settle, loop, duration, onStats],
  );
  useClock(running, 30, draw);

  const seconds = reduced ? (STILL_AT[mood] ?? 0) : frame;
  const xml = timed(`abii:${mood}`, () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${abiiFrame(mood, seconds)}</svg>`);
  const [, , width = 1, height = 1] = viewBox.split(" ").map(Number);

  const tall = (size * height) / width;

  return (
    <View ref={ref} collapsable={false} style={{ width: size, height: tall }}>
      <FrameSvg
        xml={xml}
        cache={loop && !settle}
        perf={{ name: `abii:${mood}`, fps: 30 }}
        width={size}
        height={tall}
        accessible={Boolean(label)}
        accessibilityLabel={label || undefined}
        importantForAccessibility={label ? "yes" : "no-hide-descendants"}
      />
    </View>
  );
}
