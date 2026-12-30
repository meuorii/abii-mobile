import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, sizes, spacing, type } from "@/theme";
import { Icon } from "./icon";

/** A heading that opens and closes what is under it. */
export function Disclosure({ title, note, open, onToggle }: { title: string; note: string; open: boolean; onToggle: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={onToggle} style={styles.row}>
      <View style={styles.text}>
        <Text style={type.section}>{title}</Text>
        <Text style={type.helper}>{note}</Text>
      </View>
      <Icon name={open ? "up" : "down"} size={20} color={colors.onBlush} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: sizes.control },
  text: { flex: 1 },
});
