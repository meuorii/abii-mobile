import { router } from "expo-router";
import { useRef, useState, type ComponentRef } from "react";
import { StyleSheet, TextInput, View } from "react-native";
import { useAccountFlow } from "@/auth/flow";
import { validateLogin, type FieldErrors } from "@/auth/logic";
import { useSession } from "@/auth/session";
import { useAuthMotion } from "@/components/auth-motion";
import { AuthScreen, FooterPrompt, TextLink } from "@/components/auth-screen";
import { Field } from "@/components/form";
import { Button, Notice } from "@/components/ui";

export default function LoginScreen() {
  const { login } = useAccountFlow();
  const motion = useAuthMotion();
  const { state } = useSession();
  const notice = state.status === "signedOut" ? state.notice : undefined;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [shown, setShown] = useState(false);
  const [typing, setTyping] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState("");
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);

  const submit = async () => {
    if (busy) return;
    const found = validateLogin(email, password);
    setErrors(found);
    setError("");
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      if ((await login(email.trim(), password)) === "verify") {
        setBusy(false);
        motion.leave(() => router.push("/verify"));
      }
    } catch (caught) {
      // The typed email and password stay in the fields.
      setError(caught instanceof Error ? caught.message : "We couldn't sign you in.");
      setBusy(false);
    }
  };

  return (
    <AuthScreen
      motion={motion}
      scene="login"
      hidden={typing && !shown}
      eyebrow="Your study space awaits"
      title="Welcome back!"
      description="Sign in to continue studying."
      footer={<FooterPrompt question="New to Abii?" label="Create an account" onPress={() => motion.leave(() => router.replace("/register"))} />}
    >
      <Field label="Email address" error={errors.email} placeholder="you@example.com" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} autoComplete="email" keyboardType="email-address" returnKeyType="next" onSubmitEditing={() => passwordInput.current?.focus()} />
      <Field ref={passwordInput} label="Password" error={errors.password} placeholder="Enter your password" value={password} onChangeText={setPassword} reveal={{ shown, toggle: () => setShown((value) => !value) }} autoCapitalize="none" autoCorrect={false} autoComplete="current-password" onFocus={() => setTyping(true)} onBlur={() => setTyping(false)} onSubmitEditing={() => void submit()} />
      <View style={styles.forgot}>
        <TextLink label="Forgot password?" onPress={() => motion.leave(() => router.push("/forgot"))} />
      </View>
      {error ? <Notice tone="error">{error}</Notice> : notice ? <Notice tone="info">{notice}</Notice> : null}
      <Button label="Sign In" busy={busy} onPress={() => void submit()} />
    </AuthScreen>
  );
}

const styles = StyleSheet.create({ forgot: { alignSelf: "flex-end", marginTop: -8 } });
