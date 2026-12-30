import type { BottomTabBarProps } from "expo-router/js-tabs";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, radius, shadows, spacing } from "@/theme";
import { Icon, type IconName } from "./icon";
import { PressableScale } from "./pressable-scale";

const TABS: Record<string, { label: string; icon: IconName }> = {
  index: { label: "Home", icon: "home" },
  subjects: { label: "Subjects", icon: "book" },
  review: { label: "Review", icon: "cards" },
  profile: { label: "Profile", icon: "user" },
};

/** Space screens keep free at the bottom so the floating bar covers nothing. */
export const TAB_BAR_SPACE = 112;

export function FloatingTabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.wrap, { bottom: insets.bottom + spacing.md }]} pointerEvents="box-none">
      <View style={styles.bar} accessibilityRole="tablist">
        {state.routes.map((route, index) => {
          const tab = TABS[route.name];
          if (!tab) return null;
          const active = state.index === index;
          return (
            <PressableScale
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected: active }}
              onPress={() => {
                const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                if (!active && !event.defaultPrevented) navigateToTab(route.key);
              }}
              style={[styles.item, active && styles.active]}
            >
              <Icon name={tab.icon} size={24} color={active ? colors.primaryForeground : colors.muted} />
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  bar: { flexDirection: "row", gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.pill, padding: spacing.sm, ...shadows.floating },
  item: { width: 52, height: 52, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  active: { backgroundColor: colors.primary },
});
