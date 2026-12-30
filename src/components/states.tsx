import { StyleSheet, Text, View } from "react-native";
import { colors, radius, spacing, type } from "@/theme";
import { Card } from "./card";
import { Button } from "./ui";

/** A plain placeholder block. Never put the mascot in a skeleton. */
export function Skeleton({ height, width = "100%" }: { height: number; width?: number | `${number}%` }) {
  return <View style={[styles.skeleton, { height, width }]} accessibilityLabel="Loading" />;
}

type StateProps = { title: string; message: string; action?: { label: string; onPress: () => void } };

export function EmptyState({ title, message, action }: StateProps) {
  return (
    <Card>
      <Text style={[type.section, styles.center]}>{title}</Text>
      <Text style={[type.muted, styles.center]}>{message}</Text>
      {action ? <Button label={action.label} onPress={action.onPress} /> : null}
    </Card>
  );
}

export function ErrorState({ title = "Something went wrong", message, onRetry }: { title?: string; message: string; onRetry: () => void }) {
  return <EmptyState title={title} message={message} action={{ label: "Try again", onPress: onRetry }} />;
}

export function OfflineState({ message = "Check your connection, then try again.", onRetry }: { message?: string; onRetry: () => void }) {
  return <ErrorState title="No connection" message={message} onRetry={onRetry} />;
}

const styles = StyleSheet.create({
  skeleton: { backgroundColor: colors.border, opacity: 0.55, borderRadius: radius.select, marginBottom: spacing.xs },
  center: { textAlign: "center" },
});
