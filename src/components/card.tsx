import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { cssEaseOut, duration } from "@/motion";
import { colors, radius, shadows, spacing, type } from "@/theme";
import { Icon, type IconName } from "./icon";
import { PressableScale } from "./pressable-scale";

export function Card({ children }: { children: ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

/** A choice shown as a card. Used instead of radio buttons. */
export function SelectCard({ title, description, icon, selected, onPress, multiple = false, disabled = false, compact = false }: { compact?: boolean; disabled?: boolean; multiple?: boolean; title: string; description?: string; icon?: IconName; selected: boolean; onPress: () => void }) {
  return (
    <PressableScale accessibilityRole={multiple ? "checkbox" : "radio"} accessibilityState={{ checked: selected, disabled }} disabled={disabled} onPress={onPress} style={[styles.selectOuter, compact && styles.fill, disabled && { opacity: 0.5 }]}>
      <Animated.View
        style={[
          styles.select,
          compact && styles.compact,
          { backgroundColor: selected ? colors.secondarySurface : colors.surface, borderColor: selected ? colors.primary : "transparent" },
          { transitionProperty: ["backgroundColor", "borderColor"], transitionDuration: duration.selection, transitionTimingFunction: cssEaseOut },
        ]}
      >
        {icon ? <Icon name={icon} size={24} color={colors.primaryActive} /> : null}
        <View style={styles.selectText}>
          <Text style={type.label}>{title}</Text>
          {description ? <Text style={type.helper}>{description}</Text> : null}
        </View>
        {selected && !compact ? <Icon name="check" size={18} color={colors.primaryActive} /> : null}
      </Animated.View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.card, padding: 20, gap: spacing.md, ...shadows.card },
  selectOuter: { borderRadius: radius.select, ...shadows.card },
  select: { minHeight: 72, borderRadius: radius.select, borderWidth: 2, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, flexDirection: "row", alignItems: "center", gap: spacing.md },
  selectText: { flex: 1, gap: 2 },
  fill: { flex: 1 },
  compact: { flexGrow: 1, alignItems: "flex-start", paddingHorizontal: spacing.md },
});
