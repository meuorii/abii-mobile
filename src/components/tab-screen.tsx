import { Children, isValidElement, type ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { colors, spacing } from "@/theme";
import { EntranceProvider, Rise, useEntrance } from "./entrance";
import { Loaded } from "./loaded";
import { TAB_BAR_SPACE } from "./tab-bar";

/** Hero on top, content below, room for the floating tab bar. Each block arrives as it comes into view. */
export function TabScreen({ hero, children }: { hero: ReactNode; children: ReactNode }) {
  const entrance = useEntrance();
  return (
    <EntranceProvider value={entrance}>
      <ScrollView style={styles.screen} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled"
        onScroll={entrance.check} scrollEventThrottle={32} onContentSizeChange={entrance.check}>
        {hero}
        <View style={styles.content}>
          {Children.toArray(children).map((child, index) => {
            // Loaded reveals its own blocks.
            if (isValidElement(child) && child.type === Loaded) return child;
            return <Rise key={isValidElement(child) ? child.key : index}>{child}</Rise>;
          })}
        </View>
      </ScrollView>
    </EntranceProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingBottom: TAB_BAR_SPACE },
  content: { padding: spacing.xl, gap: spacing.lg },
});
