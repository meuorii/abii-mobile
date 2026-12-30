import { useCallback, useEffect, useRef, useState, type ComponentRef } from "react";
import { useWindowDimensions, View } from "react-native";
import { FrameSvg } from "@/mascot/frame-svg";
import { useClock, useForeground, useLiveReducedMotion } from "@/mascot/use-motion";
import { BADGE_DURATION, badgeFrame, badgeStill, type VectorBadgeId } from "./badge-frames";
import { grey } from "./grey";

/** True while any part of the view is inside the window. Checked a few times a second. */
function useOnScreen(active: boolean) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const { height } = useWindowDimensions();
  const [onScreen, setOnScreen] = useState(false);
  useEffect(() => {
    if (!active) return;
    const check = () => ref.current?.measureInWindow((_x, y, _width, size) => setOnScreen(y + size > 0 && y < height));
    check();
    const timer = setInterval(check, 300);
    return () => clearInterval(timer);
  }, [active, height]);
  return [ref, onScreen] as const;
}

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
  const moves = !locked && !reduced && visible && foreground;
  const [ref, onScreen] = useOnScreen(moves);
  const [seconds, setSeconds] = useState(() => badgeStill(id));
  // Starts from the still pose, so nothing jumps when the movement begins.
  const draw = useCallback((played: number) => setSeconds((badgeStill(id) + played) % BADGE_DURATION), [id]);
  const [ready, setReady] = useState(delay === 0);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);
  useClock(moves && onScreen && ready, fps, draw);

  const frame = badgeFrame(id, locked || reduced ? badgeStill(id) : seconds);
  const xml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">${locked ? grey(frame) : frame}</svg>`;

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
      <FrameSvg xml={xml} width={size} height={size} />
    </View>
  );
}
