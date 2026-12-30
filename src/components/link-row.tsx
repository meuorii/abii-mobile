import { StyleSheet, Text, View } from "react-native";
import { colors, radius, shadows, sizes, spacing, type } from "@/theme";
import { Icon, type IconName } from "./icon";
import { PressableScale } from "./pressable-scale";

/** A row or tile that opens something. */
export function LinkRow({ title, description, icon, onPress }: { title: string; description?: string; icon?: IconName; onPress: () => void }) {
  return (
    <PressableScale accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={styles.row} pressedStyle={{ backgroundColor: colors.surfaceHover }}>
      {icon ? <Icon name={icon} size={22} color={colors.primaryActive} /> : null}
      <View style={styles.text}>
        <Text style={type.label}>{title}</Text>
        {description ? <Text style={type.helper}>{description}</Text> : null}
      </View>
      <Icon name="chevron" size={16} color={colors.muted} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: sizes.control + 8, flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderRadius: radius.select, backgroundColor: colors.surface, ...shadows.card },
  text: { flex: 1, gap: 2 },
});
