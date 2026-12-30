import type { ComponentRef, ReactNode, Ref } from "react";
import { KeyboardAvoidingView, ScrollView, StyleSheet, View, type ScrollViewProps } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { holdForScroll } from "@/mascot/stage";
import { colors, spacing } from "@/theme";
import { EntranceProvider, scrollReport, useEntrance } from "./entrance";

type Props = { hero: ReactNode; children: ReactNode; refreshControl?: ScrollViewProps["refreshControl"]; scrollRef?: Ref<ComponentRef<typeof ScrollView>> };

/** A pushed screen with a hero and a form, without the tab bar. The hero and `Rise` blocks arrive like on the tabs. */
export function FormScreen({ hero, children, refreshControl, scrollRef }: Props) {
  const insets = useSafeAreaInsets();
  const entrance = useEntrance();
  const report = scrollReport(entrance, insets.bottom);
  return (
    <EntranceProvider value={entrance}>
      <KeyboardAvoidingView style={styles.screen} behavior="padding">
        <ScrollView {...report} ref={scrollRef} contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }} keyboardShouldPersistTaps="handled" refreshControl={refreshControl}
          onScroll={(event) => { holdForScroll(); report.onScroll(event); }}>
          {hero}
          <View style={styles.content}>{children}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </EntranceProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, gap: 20 },
});
