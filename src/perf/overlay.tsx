import { useEffect, useRef, useState } from "react";
import { Dimensions, Platform, Pressable, Share, StyleSheet, Text, View } from "react-native";
import { useFrameCallback, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { running, stats } from ".";
import { missedFrames } from "./stats";

const SECONDS_KEPT = 5;
type Reading = { js: number; ui: number; jsMissed: number; uiMissed: number; running: number };

/** A small readout on top of every screen. It redraws once a second and lets touches through. */
export function PerfOverlay() {
  const insets = useSafeAreaInsets();
  const [reading, setReading] = useState<Reading>({ js: 0, ui: 0, jsMissed: 0, uiMissed: 0, running: 0 });
  const uiFrames = useSharedValue(0);
  const uiMissed = useSharedValue(0);
  useFrameCallback((frame) => {
    "worklet";
    const gap = frame.timeSincePreviousFrame ?? 0;
    uiFrames.set(uiFrames.get() + 1);
    if (gap > 25) uiMissed.set(uiMissed.get() + Math.round(gap / (1000 / 60)) - 1);
  });
  const totals = useRef({ jsMissed: 0, uiMissed: 0, seconds: 0, js: 0, ui: 0 });

  useEffect(() => {
    let frames = 0;
    let missed = 0;
    let previous: number | null = null;
    let since = performance.now();
    let request = 0;
    const recent: { js: number; ui: number }[] = [];
    let lastUi = { frames: uiFrames.get(), missed: uiMissed.get() };
    const tick = (now: number) => {
      if (previous !== null) missed += missedFrames(now - previous);
      previous = now;
      frames += 1;
      if (now - since >= 1000) {
        const ui = { frames: uiFrames.get(), missed: uiMissed.get() };
        recent.push({ js: missed, ui: ui.missed - lastUi.missed });
        if (recent.length > SECONDS_KEPT) recent.shift();
        const js = Math.round((frames * 1000) / (now - since));
        const uiFps = Math.round(((ui.frames - lastUi.frames) * 1000) / (now - since));
        const all = totals.current;
        all.seconds += 1;
        all.js += js;
        all.ui += uiFps;
        all.jsMissed += missed;
        all.uiMissed += ui.missed - lastUi.missed;
        setReading({ js, ui: uiFps, jsMissed: recent.reduce((sum, s) => sum + s.js, 0), uiMissed: recent.reduce((sum, s) => sum + s.ui, 0), running: running.count });
        frames = 0;
        missed = 0;
        since = now;
        lastUi = ui;
      }
      request = requestAnimationFrame(tick);
    };
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [uiFrames, uiMissed]);

  const share = () => {
    const all = totals.current;
    const size = Dimensions.get("window");
    const text = [
      `abii perf | ${Platform.OS} ${Platform.Version} | ${__DEV__ ? "dev" : "no-dev"} | ${Math.round(size.width)}x${Math.round(size.height)}`,
      `overall ${all.seconds}s | js ${(all.js / (all.seconds || 1)).toFixed(0)}fps | ui ${(all.ui / (all.seconds || 1)).toFixed(0)}fps | dropped js ${all.jsMissed} ui ${all.uiMissed}`,
      ...stats.lines(),
    ].join("\n");
    console.log(text);
    void Share.share({ message: text });
  };
  const reset = () => {
    stats.clear();
    totals.current = { jsMissed: 0, uiMissed: 0, seconds: 0, js: 0, ui: 0 };
  };

  return (
    <View style={[styles.box, { top: insets.top }]} pointerEvents="box-none">
      <View style={styles.panel} pointerEvents="none">
        <Text style={styles.text}>{`JS ${reading.js}  UI ${reading.ui} fps\ndropped 5s: ${reading.jsMissed} / ${reading.uiMissed}\nanimations: ${reading.running}`}</Text>
      </View>
      <View style={styles.row} pointerEvents="box-none">
        <Pressable style={styles.button} onPress={share} accessibilityRole="button"><Text style={styles.text}>Copy results</Text></Pressable>
        <Pressable style={styles.button} onPress={reset} accessibilityRole="button"><Text style={styles.text}>Reset</Text></Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { position: "absolute", left: 0, right: 0, alignItems: "center", gap: 4, zIndex: 100 },
  panel: { backgroundColor: "rgba(48,38,43,0.8)", borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  row: { flexDirection: "row", gap: 8 },
  button: { backgroundColor: "rgba(48,38,43,0.8)", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  text: { color: "#FFFFFF", fontSize: 11, lineHeight: 15, textAlign: "center" },
});
