import { useIsFocused } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Button, Screen } from "@/components/ui";
import { AbiiMascot, type FrameStats, type TestMood } from "@/mascot/abii-mascot";
import { colors, radius, spacing, type } from "@/theme";

const MOODS: TestMood[] = ["idle", "welcome", "correct"];

export default function AbiiTestScreen() {
  const [play, setPlay] = useState<{ mood: TestMood; run: number }>({ mood: "idle", run: 0 });
  const [stats, setStats] = useState<FrameStats | null>(null);
  const focused = useIsFocused();

  return (
    <Screen>
      <View style={styles.stage}>
        {/* A new key restarts a play-once clip. */}
        <AbiiMascot key={play.run} mood={play.mood} visible={focused} onStats={setStats} />
      </View>
      <Text style={type.muted}>
        {stats ? `${stats.fps} updates per second, ${stats.buildMs.toFixed(1)} ms to build a frame` : "Measuring…"}
      </Text>
      {MOODS.map((mood) => (
        <Button key={mood} label={mood} variant={play.mood === mood ? "primary" : "outline"} onPress={() => { setStats(null); setPlay(({ run }) => ({ mood, run: run + 1 })); }} />
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stage: { alignItems: "center", backgroundColor: colors.secondarySurface, borderRadius: radius.card, paddingTop: spacing.lg, paddingHorizontal: spacing.lg, overflow: "hidden" },
});
