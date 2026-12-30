import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { FrameSvg, StillSvg } from "@/mascot/frame-svg";
import { onboardingAbii, ONBOARDING_LOOP, ONBOARDING_STILL, OVERSCAN, SCENES, type OnboardingScene } from "@/mascot/onboarding-scene";
import { loopTime } from "@/mascot/pacing";
import { timed } from "@/perf";
import { useClock } from "@/mascot/use-motion";

/** How far behind the page the background stays while swiping. */
const PARALLAX = 0.3;

type Props = {
  scene: OnboardingScene;
  label: string;
  width: number;
  height: number;
  /** Only the page in front animates. */
  playing: boolean;
  reduced: boolean;
  index: number;
  scrollX: SharedValue<number>;
};

export function OnboardingArt({ scene, label, width, height, playing, reduced, index, scrollX }: Props) {
  const [seconds, setSeconds] = useState(0);
  useClock(playing && !reduced, 24, useCallback((value: number) => setSeconds(loopTime(value, ONBOARDING_LOOP, 24)), []));
  const t = reduced ? ONBOARDING_STILL[scene] : seconds;
  const layers = SCENES[scene];
  // The 390 x 520 board covers the space and stays on its bottom edge.
  const scale = Math.max(width / 390, height / 520);
  const board = { position: "absolute" as const, bottom: 0, left: (width - 390 * scale) / 2, width: 390 * scale, height: 520 * scale };
  const wide = { ...board, left: board.left - OVERSCAN * scale, width: (390 + 2 * OVERSCAN) * scale };
  const behind = useAnimatedStyle(() => ({ transform: [{ translateX: reduced ? 0 : PARALLAX * (scrollX.get() - index * width) }] }));

  return (
    <View style={{ width, height, overflow: "hidden" }} accessible accessibilityRole="image" accessibilityLabel={label}>
      <Animated.View style={[StyleSheet.absoluteFill, behind]}>
        <StillSvg style={wide} xml={layers.back} width={wide.width} height={wide.height} />
        <FrameSvg cache style={wide} xml={timed(`onboarding:${scene}:background`, () => layers.life(t))} perf={{ name: `onboarding:${scene}:background`, fps: 24 }} width={wide.width} height={wide.height} />
      </Animated.View>
      <FrameSvg cache style={board} xml={timed(`onboarding:${scene}:abii`, () => onboardingAbii(scene, t))} perf={{ name: `onboarding:${scene}:abii`, fps: 24 }} width={board.width} height={board.height} />
      <StillSvg style={board} xml={layers.front} width={board.width} height={board.height} />
      <FrameSvg cache style={board} xml={timed(`onboarding:${scene}:props`, () => layers.props(t))} perf={{ name: `onboarding:${scene}:props`, fps: 24 }} width={board.width} height={board.height} />
    </View>
  );
}
