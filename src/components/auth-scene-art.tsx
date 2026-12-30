import { useIsFocused } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { abiiInScene, FRONT, REACTION_SECONDS, ROOM, STILL, type Reaction, type SceneKind } from "@/mascot/auth-scene";
import { FrameSvg, StillSvg } from "@/mascot/frame-svg";
import { timed } from "@/perf";
import { useClock, useForeground, useLiveReducedMotion } from "@/mascot/use-motion";

/** A new `id` plays the reaction again. */
export type ReactionEvent = { mood: Reaction; id: number };

export function AuthSceneArt({ kind, hidden = false, reaction }: { kind: SceneKind; hidden?: boolean; reaction?: ReactionEvent | null }) {
  const reduced = useLiveReducedMotion();
  const foreground = useForeground();
  const focused = useIsFocused();
  const [seconds, setSeconds] = useState(0);
  const [started, setStarted] = useState({ id: 0, at: 0 });
  if (reaction && reaction.id !== started.id) setStarted({ id: reaction.id, at: seconds });
  // A reaction is never held back.
  useClock(focused && foreground && !reduced, 30, useCallback((value: number) => setSeconds(value), []), { steady: Boolean(reaction && seconds - started.at < REACTION_SECONDS[reaction.mood]) });
  const since = seconds - started.at;
  // With reduced motion the clock is stopped, so the reaction face simply stays.
  const reacting = reaction && since < REACTION_SECONDS[reaction.mood] ? { mood: reaction.mood, since: reduced ? 0.4 : since } : undefined;
  const still = reduced ? STILL[kind] : seconds;
  return (
    <View style={styles.fill} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <StillSvg style={StyleSheet.absoluteFill} xml={ROOM[kind]} width="100%" height="100%" />
      <FrameSvg style={StyleSheet.absoluteFill} xml={timed(`auth:${kind}`, () => abiiInScene(kind, still, { hidden, reaction: reacting }))} perf={{ name: `auth:${kind}`, fps: 30 }} width="100%" height="100%" />
      <StillSvg style={StyleSheet.absoluteFill} xml={FRONT[kind]} width="100%" height="100%" />
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
