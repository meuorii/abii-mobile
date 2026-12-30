import type { ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { colors, spacing } from "@/theme";
import { TAB_BAR_SPACE } from "./tab-bar";

/** Hero on top, content below, room for the floating tab bar. */
export function TabScreen({ hero, children }: { hero: ReactNode; children: ReactNode }) {
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      {hero}
      <View style={styles.content}>{children}</View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingBottom: TAB_BAR_SPACE },
  content: { padding: spacing.xl, gap: spacing.lg },
});
