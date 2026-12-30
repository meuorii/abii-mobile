import { Pressable, StyleSheet, Text } from "react-native";
import Animated from "react-native-reanimated";
import { cssEaseOut, duration } from "@/motion";
import { colors, radius, spacing, type } from "@/theme";

export function SegmentedTabs<T extends string>({ options, value, onChange }: { options: readonly { value: T; label: string }[]; value: T; onChange: (value: T) => void }) {
  return (
    <Animated.View style={styles.track} accessibilityRole="tablist">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable key={option.value} style={styles.slot} accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={() => onChange(option.value)}>
            <Animated.View style={[styles.tab, { backgroundColor: active ? colors.surface : "rgba(255,255,255,0)" }, { transitionProperty: "backgroundColor", transitionDuration: duration.selection, transitionTimingFunction: cssEaseOut }]}>
              <Text style={[type.label, { color: active ? colors.onBlush : colors.muted }]}>{option.label}</Text>
            </Animated.View>
          </Pressable>
        );
      })}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: "row", backgroundColor: colors.secondarySurface, borderRadius: radius.pill, padding: spacing.xs },
  slot: { flex: 1 },
  tab: { minHeight: 44, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.sm },
});
