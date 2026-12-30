import { StyleSheet, Text } from "react-native";
import { type } from "@/theme";
import { Card } from "./card";
import { Button } from "./ui";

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

export function OfflineState({ title = "No connection", message = "Check your connection, then try again.", onRetry }: { title?: string; message?: string; onRetry: () => void }) {
  return <ErrorState title={title} message={message} onRetry={onRetry} />;
}

const styles = StyleSheet.create({
  center: { textAlign: "center" },
});
