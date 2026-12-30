import { useState, type ReactNode } from "react";
import { Pressable, type PressableProps } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { cssEaseOut } from "@/motion";

/** Short enough to feel immediate, long enough that the start of a scroll does not count. */
export const PRESS_DELAY = 90;

/** A transform that eases to its new value. */
export const holdMotion = { transitionProperty: "transform" as const, transitionDuration: 220, transitionTimingFunction: cssEaseOut };

type Props = Omit<PressableProps, "children" | "style" | "onPressIn" | "onPressOut"> & {
  /** `held` asks for movement. `tinted` is the still feedback used when motion is reduced. */
  children: (state: { held: boolean; tinted: boolean }) => ReactNode;
};

/** A card that reacts while it is held. Releasing does what a tap does. */
export function HoldCard({ children, ...props }: Props) {
  const [pressed, setPressed] = useState(false);
  const reduced = useReducedMotion();
  const held = pressed && !reduced;
  return (
    <Pressable {...props} unstable_pressDelay={PRESS_DELAY} onPressIn={() => setPressed(true)} onPressOut={() => setPressed(false)}>
      <Animated.View style={[holdMotion, { transform: [{ scale: held ? 0.98 : 1 }] }]}>{children({ held, tinted: pressed && reduced })}</Animated.View>
    </Pressable>
  );
}
