import { Children, isValidElement, useState, type ReactElement, type ReactNode } from "react";
import { FlatList, ScrollView, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { holdForScroll } from "@/mascot/stage";
import { colors, sizes, spacing } from "@/theme";
import { EntranceProvider, ListRise, Rise, useEntrance } from "./entrance";
import { Loaded } from "./loaded";
import { TAB_BAR_SPACE } from "./tab-bar";

/** A long list under the content. Only the rows near the screen are built. */
export type ScreenList = {
  rows: { id: string; node: ReactElement }[];
  onEndReached: () => void;
};

/** Hero on top, content below, room for the floating tab bar. Each block arrives as it comes into view. */
export function TabScreen({ hero, children, list }: { hero: ReactNode; children: ReactNode; list?: ScreenList }) {
  const entrance = useEntrance();
  const insets = useSafeAreaInsets();
  // Behind the status bar: the hero's color while the hero is there, then the page's.
  const [past, setPast] = useState(false);
  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    holdForScroll();
    entrance.scroll();
    setPast(event.nativeEvent.contentOffset.y >= sizes.hero);
  };
  const top = (
    <>
      {hero}
      <View style={[styles.content, list && styles.aboveList]}>
        {Children.toArray(children).map((child, index) => {
          // Loaded reveals its own blocks.
          if (isValidElement(child) && child.type === Loaded) return child;
          return <Rise key={isValidElement(child) ? child.key : index}>{child}</Rise>;
        })}
      </View>
    </>
  );
  const shared = { style: styles.screen, contentContainerStyle: styles.scroll, keyboardShouldPersistTaps: "handled" as const, onScroll, scrollEventThrottle: 32, onContentSizeChange: entrance.check };
  return (
    <EntranceProvider value={entrance}>
      <View style={styles.screen}>
        {list ? (
          <FlatList
            {...shared}
            data={list.rows}
            keyExtractor={(row) => row.id}
            renderItem={({ item, index }) => <View style={styles.row}><ListRise id={item.id} index={index}>{item.node}</ListRise></View>}
            ListHeaderComponent={top}
            onEndReached={list.onEndReached}
            onEndReachedThreshold={0.8}
            windowSize={9}
            removeClippedSubviews={false}
          />
        ) : <ScrollView {...shared}>{top}</ScrollView>}
        <View pointerEvents="none" style={[styles.statusBar, { height: insets.top, backgroundColor: past ? colors.background : colors.secondarySurface }]} />
      </View>
    </EntranceProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingBottom: TAB_BAR_SPACE },
  content: { padding: spacing.xl, gap: spacing.lg },
  aboveList: { paddingBottom: spacing.lg },
  row: { paddingHorizontal: spacing.xl, paddingBottom: spacing.md },
  statusBar: { position: "absolute", top: 0, left: 0, right: 0 },
});
