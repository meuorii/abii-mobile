import { useIsFocused } from "expo-router";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { View } from "react-native";
import { FrameSvg } from "@/mascot/frame-svg";
import { loopTime } from "@/mascot/pacing";
import { badgeSlots, MAX_MOVING_BADGES } from "@/mascot/stage";
import { timed } from "@/perf";
import { useClock, useForeground, useLiveReducedMotion } from "@/mascot/use-motion";
import { useOnScreen } from "@/mascot/use-on-screen";
import { BADGE_DURATION, badgeFrame, badgeStill, type VectorBadgeId } from "./badge-frames";
import { grey } from "./grey";

type Props = {
  id: VectorBadgeId;
  size: number;
  /** Locked badges are grey and do not move. */
  locked?: boolean;
  /** False while something covers the badge. */
  visible?: boolean;
  /** Each frame is parsed again, so grids use a low rate. */
  fps?: number;
  /** Milliseconds before it starts moving, so a grid does not start all at once. */
  delay?: number;
  /** Screen reader text. Leave empty when the art is decoration. */
  label?: string;
};

export function BadgeArt({ id, size, locked = false, visible = true, fps = 12, delay = 0, label = "" }: Props) {
  const reduced = useLiveReducedMotion();
  const foreground = useForeground();
  const focused = useIsFocused();
  const moves = !locked && !reduced && visible && foreground && focused;
  const [ref, onScreen] = useOnScreen(moves, false);
  const [seconds, setSeconds] = useState(() => badgeStill(id));
  // Starts from the still pose, so nothing jumps when the movement begins.
  const draw = useCallback((played: number) => setSeconds(loopTime(badgeStill(id) + played, BADGE_DURATION, fps)), [id, fps]);
  const [ready, setReady] = useState(delay === 0);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);
  // Only a few move at once; the others keep the pose they have.
  const [owner] = useState(() => ({}));
  const wants = moves && onScreen && ready;
  useEffect(() => {
    if (!wants) return;
    badgeSlots.request(owner);
    return () => badgeSlots.release(owner);
  }, [wants, owner]);
  const slot = useSyncExternalStore(badgeSlots.subscribe, () => badgeSlots.slotOf(owner));
  useClock(wants && slot >= 0, fps, draw, { offset: (Math.max(0, slot) * 1000) / fps / MAX_MOVING_BADGES });

  const frame = badgeFrame(id, locked || reduced ? badgeStill(id) : seconds);
  // All badges are reported together.
  const xml = timed("badge", () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">${locked ? grey(frame) : frame}</svg>`);

  return (
    <View
      ref={ref}
      collapsable={false}
      style={{ width: size, height: size, opacity: locked ? 0.7 : 1 }}
      accessible={Boolean(label)}
      accessibilityRole={label ? "image" : undefined}
      accessibilityLabel={label || undefined}
      importantForAccessibility={label ? "yes" : "no-hide-descendants"}
    >
      <FrameSvg xml={xml} cache={!locked} perf={{ name: "badge", fps }} width={size} height={size} />
    </View>
  );
}
