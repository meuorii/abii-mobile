import { useIsFocused } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Button, Screen } from "@/components/ui";
import { AbiiMascot, CROP, type FrameStats } from "@/mascot/abii-mascot";
import { colors, radius, spacing, type } from "@/theme";

const MOODS = ["idle", "welcome", "correct"] as const;

export default function AbiiTestScreen() {
  const [play, setPlay] = useState<{ mood: (typeof MOODS)[number]; run: number }>({ mood: "idle", run: 0 });
  const [stats, setStats] = useState<FrameStats | null>(null);
  const focused = useIsFocused();

  return (
    <Screen>
      <View style={styles.stage}>
        {/* A new key restarts a play-once clip. */}
        <AbiiMascot key={play.run} mood={play.mood} visible={focused} size={280} viewBox={CROP.feedback} label={`Abii mascot, ${play.mood}`} onStats={setStats} />
      </View>
      <Text style={type.muted}>{stats ? `${stats.fps} updates per second` : "Measuring…"}</Text>
      {MOODS.map((mood) => (
        <Button key={mood} label={mood} variant={play.mood === mood ? "primary" : "outline"} onPress={() => { setStats(null); setPlay(({ run }) => ({ mood, run: run + 1 })); }} />
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stage: { alignItems: "center", backgroundColor: colors.secondarySurface, borderRadius: radius.card, paddingTop: spacing.lg, paddingHorizontal: spacing.lg, overflow: "hidden" },
});
