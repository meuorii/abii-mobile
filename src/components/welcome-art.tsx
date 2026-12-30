import { useIsFocused } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { SvgXml } from "react-native-svg";
import { FrameSvg } from "@/mascot/frame-svg";
import { useClock, useForeground, useLiveReducedMotion } from "@/mascot/use-motion";
import { WELCOME_DESK, WELCOME_ROOM, WELCOME_STILL, welcomeAbii } from "@/mascot/welcome-scene";

export function WelcomeArt({ height }: { height: number }) {
  const reduced = useLiveReducedMotion();
  const foreground = useForeground();
  const focused = useIsFocused();
  const [seconds, setSeconds] = useState(0);
  useClock(focused && foreground && !reduced, 30, useCallback((value: number) => setSeconds(value), []));
  return (
    <View style={{ height }} accessible accessibilityRole="image" accessibilityLabel="Abii studying at a desk, then standing up and waving">
      <SvgXml style={StyleSheet.absoluteFill} xml={WELCOME_ROOM} width="100%" height="100%" />
      <FrameSvg style={StyleSheet.absoluteFill} xml={welcomeAbii(reduced ? WELCOME_STILL : seconds)} width="100%" height="100%" />
      <SvgXml style={StyleSheet.absoluteFill} xml={WELCOME_DESK} width="100%" height="100%" />
    </View>
  );
}
