import type { ComponentRef, ReactNode, Ref } from "react";
import { KeyboardAvoidingView, ScrollView, StyleSheet, View, type ScrollViewProps } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { holdForScroll } from "@/mascot/stage";
import { colors, spacing } from "@/theme";
import { EntranceProvider, useEntrance } from "./entrance";

type Props = { hero: ReactNode; children: ReactNode; refreshControl?: ScrollViewProps["refreshControl"] };

/** A pushed screen with a hero and a form, without the tab bar. */
export function FormScreen({ hero, children, refreshControl, onScroll, onContentSizeChange, scrollRef }: Props & { onScroll?: () => void; onContentSizeChange?: () => void; scrollRef?: Ref<ComponentRef<typeof ScrollView>> }) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={styles.screen} behavior="padding">
      <ScrollView ref={scrollRef} contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }} keyboardShouldPersistTaps="handled" refreshControl={refreshControl}
        onScroll={() => { holdForScroll(); onScroll?.(); }} scrollEventThrottle={32} onContentSizeChange={onContentSizeChange}>
        {hero}
        <View style={styles.content}>{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** A FormScreen whose hero and `Rise` blocks arrive like on the tabs. The screen marks its own blocks. */
export function AnimatedFormScreen(props: Props) {
  const entrance = useEntrance();
  return (
    <EntranceProvider value={entrance}>
      <FormScreen {...props} onScroll={entrance.check} onContentSizeChange={entrance.check} />
    </EntranceProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, gap: 20 },
});
