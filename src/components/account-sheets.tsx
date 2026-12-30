import * as Haptics from "expo-haptics";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSession, type User } from "@/auth/session";
import { passwordProblem } from "@/profile/logic";
import { useSubmit } from "@/subjects/data";
import { spacing, type } from "@/theme";
import { BottomSheet } from "./bottom-sheet";
import { Field } from "./form";
import { useToast } from "./toast";
import { Button, Notice } from "./ui";

const EMPTY = { current: "", next: "", confirm: "" };

/** Mount it only while open, so passwords are never kept. */
export function PasswordSheet({ onClose }: { onClose: () => void }) {
  const { state, request, accept, forget } = useSession();
  const toast = useToast();
  const submit = useSubmit();
  const [values, setValues] = useState(EMPTY);
  const [shown, setShown] = useState(false);
  const reveal = { shown, toggle: () => setShown((value) => !value) };
  const set = (key: keyof typeof EMPTY) => (value: string) => { setValues((current) => ({ ...current, [key]: value })); submit.reset(); };
  const problem = passwordProblem(values.current, values.next, values.confirm);

  const change = () => submit.run(async () => {
    const user = (state as { user: User }).user;
    const result = await request<{ message: string; token?: string }>("/api/account/password", {
      method: "PATCH",
      body: { currentPassword: values.current, newPassword: values.next, confirmPassword: values.confirm },
      timeout: 30000,
    });
    toast("success", result.message);
    onClose();
    // The server ended every older session and gave this phone a new one.
    if (result.token) await accept(result.token, user);
    else await forget();
  });

  return (
    <BottomSheet visible title="Change your password" onClose={() => !submit.busy && onClose()}>
      <Field label="Current password" value={values.current} onChangeText={set("current")} autoComplete="current-password" autoCapitalize="none" reveal={reveal} />
      <Field label="New password" value={values.next} onChangeText={set("next")} autoComplete="new-password" autoCapitalize="none" maxLength={128} reveal={reveal} />
      <Field label="Confirm new password" value={values.confirm} onChangeText={set("confirm")} autoComplete="new-password" autoCapitalize="none" maxLength={128} reveal={reveal}
        error={values.confirm && values.next !== values.confirm ? "The new passwords do not match." : undefined} />
      <Text style={type.helper}>Use at least 8 characters. Your other devices will need to sign in again.</Text>
      {submit.error ? <Notice tone="error">{submit.error}</Notice> : null}
      <View style={styles.footer}>
        <View style={styles.grow}><Button label="Cancel" variant="outline" disabled={submit.busy} onPress={onClose} /></View>
        <View style={styles.grow}><Button label="Change" busy={submit.busy} disabled={Boolean(problem)} onPress={() => void change()} /></View>
      </View>
    </BottomSheet>
  );
}

export function DeleteAccountSheet({ onClose }: { onClose: () => void }) {
  const { request, forget } = useSession();
  const toast = useToast();
  const submit = useSubmit();
  const [text, setText] = useState("");

  const remove = () => submit.run(async () => {
    await request("/api/account", { method: "DELETE", body: { confirmation: "DELETE" }, timeout: 30000 });
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    toast("success", "Account deleted.");
    await forget();
  });

  return (
    <BottomSheet visible title="Delete your account?" onClose={() => !submit.busy && onClose()}>
      <Text style={type.muted}>This permanently removes your account, settings, profile, study materials, review history, quiz sessions, badge awards and notifications. This can’t be undone.</Text>
      <Field label="Type DELETE to confirm" value={text} onChangeText={setText} placeholder="DELETE" autoCapitalize="characters" autoCorrect={false} />
      {submit.error ? <Notice tone="error">{submit.error}</Notice> : null}
      <View style={styles.footer}>
        <View style={styles.grow}><Button label="Cancel" variant="outline" disabled={submit.busy} onPress={onClose} /></View>
        <View style={styles.grow}><Button label="Delete Account" variant="danger" busy={submit.busy} disabled={text !== "DELETE"} onPress={() => void remove()} /></View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  footer: { flexDirection: "row", gap: spacing.sm },
  grow: { flex: 1 },
});
