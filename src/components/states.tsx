import { StyleSheet, Text, View } from "react-native";
import { AbiiMascot } from "@/mascot/abii-mascot";
import type { AbiiStateMood } from "@/mascot/abii-frames";
import { spacing, type } from "@/theme";
import { Button } from "./ui";

type StateProps = { title: string; message: string; action?: { label: string; onPress: () => void }; mood?: AbiiStateMood };

/** Room above the head for the stars and the z's. */
const VIEW_BOX = "27 -150 1200 1340";

export function EmptyState({ title, message, action, mood = "state-empty" }: StateProps) {
  return (
    <View style={styles.state}>
      <View style={styles.mascot}><AbiiMascot mood={mood} size={220} viewBox={VIEW_BOX} /></View>
      <Text style={[type.heading, styles.center]}>{title}</Text>
      <Text style={[type.muted, styles.center, styles.message]}>{message}</Text>
      {action ? <View style={styles.action}><Button label={action.label} onPress={action.onPress} /></View> : null}
    </View>
  );
}

export function ErrorState({ title = "Abii hit a snag", message, onRetry, mood = "state-error" }: { title?: string; message: string; onRetry: () => void; mood?: AbiiStateMood }) {
  return <EmptyState mood={mood} title={title} message={message} action={{ label: "Try again", onPress: onRetry }} />;
}

export function OfflineState({ title = "Abii can’t reach the internet", message = "Reconnect, then tap Try again.", onRetry }: { title?: string; message?: string; onRetry: () => void }) {
  return <ErrorState mood="state-offline" title={title} message={message} onRetry={onRetry} />;
}

const styles = StyleSheet.create({
  state: { alignItems: "center", paddingVertical: spacing.xl, gap: spacing.sm },
  mascot: { marginBottom: spacing.sm },
  center: { textAlign: "center" },
  message: { maxWidth: 280 },
  action: { alignSelf: "stretch", marginTop: spacing.lg },
});
