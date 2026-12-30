import { useContext, useEffect, type ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { ReduceMotion, SlideInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { cover, CoverDepth } from "@/mascot/stage";
import { duration, easeSheet } from "@/motion";
import { colors, radius, spacing, type } from "@/theme";

const enter = SlideInDown.duration(duration.sheet).easing(easeSheet).reduceMotion(ReduceMotion.System);

/** Closes on the backdrop and the Android back button. */
export function BottomSheet({ visible, title, description, onClose, children, footer }: { visible: boolean; title: string; description?: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const depth = useContext(CoverDepth);
  // Drawings behind an open sheet stop.
  useEffect(() => (visible ? cover.add() : undefined), [visible]);
  return (
    <CoverDepth value={depth + 1}>
      <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
        <KeyboardAvoidingView style={styles.root} behavior="padding">
          <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" />
          <Animated.View entering={enter} style={[styles.sheet, { paddingBottom: insets.bottom + spacing.xl }]} accessibilityViewIsModal>
            <View style={styles.grabber} />
            <View style={styles.titles}>
              <Text style={type.heading} accessibilityRole="header">{title}</Text>
              {description ? <Text style={type.muted}>{description}</Text> : null}
            </View>
            <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">{children}</ScrollView>
            {footer ? <View style={styles.footer}>{footer}</View> : null}
          </Animated.View>
        </KeyboardAvoidingView>
      </Modal>
    </CoverDepth>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: "flex-end", backgroundColor: colors.scrim },
  backdrop: { flex: 1 },
  sheet: { maxHeight: "85%", backgroundColor: colors.background, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, paddingHorizontal: spacing.xl, paddingTop: spacing.md, gap: spacing.lg },
  grabber: { alignSelf: "center", width: 44, height: 5, borderRadius: radius.pill, backgroundColor: colors.border },
  content: { gap: spacing.lg },
  titles: { gap: spacing.xs },
  footer: { gap: spacing.xs },
});
