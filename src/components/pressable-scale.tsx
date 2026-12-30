import type { ReactNode } from "react";
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { useState } from "react";
import { cssEaseOut, duration } from "@/motion";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, "style" | "children"> & {
  style?: StyleProp<ViewStyle>;
  pressedStyle?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/** Press feedback on press-in: a small scale, or only the color when motion is reduced. */
export function PressableScale({ style, pressedStyle, children, onPressIn, onPressOut, ...props }: Props) {
  const [pressed, setPressed] = useState(false);
  const reduced = useReducedMotion();
  return (
    <AnimatedPressable
      {...props}
      onPressIn={(event) => { setPressed(true); onPressIn?.(event); }}
      onPressOut={(event) => { setPressed(false); onPressOut?.(event); }}
      style={[
        style,
        pressed && pressedStyle,
        { transform: [{ scale: pressed && !reduced ? 0.97 : 1 }], transitionProperty: "transform", transitionDuration: duration.press, transitionTimingFunction: cssEaseOut },
      ]}
    >
      {children}
    </AnimatedPressable>
  );
}
