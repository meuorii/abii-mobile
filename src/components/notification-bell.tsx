import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { unreadBadge } from "@/notifications/logic";
import { useUnreadCount } from "@/notifications/use-unread";
import { colors, fonts, radius, shadows, sizes } from "@/theme";
import { Icon } from "./icon";
import { PressableScale } from "./pressable-scale";

export function NotificationBell() {
  const count = useUnreadCount();
  const badge = unreadBadge(count);
  return (
    <PressableScale style={styles.button} accessibilityRole="button" accessibilityLabel={badge ? `Notifications, ${count} unread` : "Notifications"} onPress={() => router.push("/notifications")}>
      <Icon name="bell" size={22} />
      {badge ? <View style={styles.badge}><Text style={styles.count} maxFontSizeMultiplier={1.2}>{badge}</Text></View> : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: { width: sizes.touch, height: sizes.touch, borderRadius: radius.pill, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", ...shadows.card },
  badge: { position: "absolute", top: 0, right: 0, minWidth: 20, height: 20, paddingHorizontal: 4, borderRadius: radius.pill, backgroundColor: colors.primaryActive, alignItems: "center", justifyContent: "center" },
  count: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14, color: colors.primaryForeground },
});
