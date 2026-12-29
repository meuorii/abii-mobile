import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { useSession } from "@/auth/session";
import { Button, Notice, Screen } from "@/components/ui";
import { colors, fonts, radius, spacing, type } from "@/theme";

export default function LoginScreen() {
  const { signIn } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    if (!email.trim() || !password) return setError("Please enter your email and password.");
    setBusy(true);
    setError("");
    try {
      await signIn(email.trim(), password);
      router.dismissTo("/");
    } catch (caught) {
      // The typed email and password stay in the fields.
      setError(caught instanceof Error ? caught.message : "We couldn't sign you in.");
      setBusy(false);
    }
  };

  return (
    <Screen>
      <View style={styles.field}>
        <Text style={type.label}>Email</Text>
        <TextInput style={styles.input} accessibilityLabel="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} autoComplete="email" keyboardType="email-address" />
      </View>
      <View style={styles.field}>
        <Text style={type.label}>Password</Text>
        <TextInput style={styles.input} accessibilityLabel="Password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete="current-password" onSubmitEditing={() => void submit()} />
      </View>
      {error ? <Notice tone="error">{error}</Notice> : null}
      <Button label="Log in" busy={busy} onPress={() => void submit()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.sm },
  input: { minHeight: 48, borderWidth: 1, borderColor: colors.border, borderRadius: radius.control, backgroundColor: colors.surface, paddingHorizontal: spacing.lg, fontFamily: fonts.regular, fontSize: 14, color: colors.foreground },
});
