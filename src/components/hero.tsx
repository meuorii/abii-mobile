import { useIsFocused } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { AbiiMood } from "@/mascot/abii-frames";
import { AbiiMascot } from "@/mascot/abii-mascot";
import { colors, radius, sizes, spacing, type } from "@/theme";
import { Rise } from "./entrance";
import { Icon } from "./icon";

type Props = {
  eyebrow?: string;
  title: string;
  description?: string;
  mood?: AbiiMood;
  /** Replaces the mascot, e.g. the avatar on Profile. */
  right?: ReactNode;
  back?: { label: string; onPress: () => void };
  /** A button at the top right, above Abii. */
  action?: ReactNode;
};

/** Two columns: text left, Abii right. Actions go outside the hero. */
export function Hero({ eyebrow, title, description, mood = "idle", right, back, action }: Props) {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  // Bigger Abii, but the text keeps room on narrow phones.
  const { width } = useWindowDimensions();
  // With a button on top, Abii is a little smaller so they never overlap.
  const mascot = Math.round(Math.min(184, width * 0.46, action ? sizes.hero - sizes.touch - spacing.sm : 184));
  return (
    <View style={[styles.hero, { minHeight: sizes.hero + insets.top, paddingTop: insets.top }]}>
      <Rise style={styles.text}>
        {back ? (
          <Pressable style={styles.back} accessibilityRole="button" accessibilityLabel={`Back to ${back.label}`} onPress={back.onPress}>
            <Icon name="back" size={18} color={colors.onBlush} />
            <Text style={[type.label, { color: colors.onBlush }]}>{back.label}</Text>
          </Pressable>
        ) : null}
        {eyebrow ? <Text style={type.eyebrow}>{eyebrow}</Text> : null}
        <Text style={type.heading} accessibilityRole="header">{title}</Text>
        {description ? <Text style={[type.muted, styles.description]}>{description}</Text> : null}
      </Rise>
      <Rise style={[styles.right, { width: mascot }]}>{right ?? <AbiiMascot mood={mood} size={mascot} visible={focused} />}</Rise>
      {action ? <View style={[styles.action, { top: insets.top + spacing.sm }]}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: "row", gap: spacing.sm, paddingLeft: spacing.xl, backgroundColor: colors.secondarySurface, borderBottomLeftRadius: radius.sheet, borderBottomRightRadius: radius.sheet, overflow: "hidden" },
  text: { flex: 1, justifyContent: "center", gap: 6, paddingVertical: spacing.lg },
  back: { flexDirection: "row", alignItems: "center", gap: spacing.xs, minHeight: sizes.touch, alignSelf: "flex-start" },
  description: { fontSize: 13, lineHeight: 19 },
  right: { alignItems: "center", justifyContent: "flex-end" },
  action: { position: "absolute", right: spacing.lg },
});
