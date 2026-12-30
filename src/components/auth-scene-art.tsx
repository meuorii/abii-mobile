import { useIsFocused } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { SvgXml } from "react-native-svg";
import { abiiInScene, FRONT, REACTION_SECONDS, ROOM, STILL, type Reaction, type SceneKind } from "@/mascot/auth-scene";
import { FrameSvg } from "@/mascot/frame-svg";
import { useClock, useForeground, useLiveReducedMotion } from "@/mascot/use-motion";

/** A new `id` plays the reaction again. */
export type ReactionEvent = { mood: Reaction; id: number };

export function AuthSceneArt({ kind, hidden = false, reaction }: { kind: SceneKind; hidden?: boolean; reaction?: ReactionEvent | null }) {
  const reduced = useLiveReducedMotion();
  const foreground = useForeground();
  const focused = useIsFocused();
  const [seconds, setSeconds] = useState(0);
  useClock(focused && foreground && !reduced, 30, useCallback((value: number) => setSeconds(value), []));
  const [started, setStarted] = useState({ id: 0, at: 0 });
  if (reaction && reaction.id !== started.id) setStarted({ id: reaction.id, at: seconds });
  const since = seconds - started.at;
  // With reduced motion the clock is stopped, so the reaction face simply stays.
  const reacting = reaction && since < REACTION_SECONDS[reaction.mood] ? { mood: reaction.mood, since: reduced ? 0.4 : since } : undefined;
  const still = reduced ? STILL[kind] : seconds;
  return (
    <View style={styles.fill} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <SvgXml style={StyleSheet.absoluteFill} xml={ROOM[kind]} width="100%" height="100%" />
      <FrameSvg style={StyleSheet.absoluteFill} xml={abiiInScene(kind, still, { hidden, reaction: reacting })} width="100%" height="100%" />
      <SvgXml style={StyleSheet.absoluteFill} xml={FRONT[kind]} width="100%" height="100%" />
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
