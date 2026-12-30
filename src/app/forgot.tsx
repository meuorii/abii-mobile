import { router } from "expo-router";
import { useState } from "react";
import { useAccountFlow } from "@/auth/flow";
import { validateLogin } from "@/auth/logic";
import { useAuthMotion } from "@/components/auth-motion";
import { AuthScreen, TextLink } from "@/components/auth-screen";
import { Field } from "@/components/form";
import { useToast } from "@/components/toast";
import { Button, Notice } from "@/components/ui";

export default function ForgotScreen() {
  const { requestRecovery } = useAccountFlow();
  const toast = useToast();
  const motion = useAuthMotion();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [fieldError, setFieldError] = useState<string>();
  const [error, setError] = useState("");

  const submit = async () => {
    if (busy) return;
    const invalid = validateLogin(email, "-").email;
    setFieldError(invalid);
    setError("");
    if (invalid) return;
    setBusy(true);
    try {
      await requestRecovery(email.trim());
      toast("info", "If an account exists for this address, we'll send a recovery code.");
      setBusy(false);
      motion.leave(() => router.push("/code"));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "We couldn't send the code.");
      setBusy(false);
    }
  };

  return (
    <AuthScreen
      motion={motion}
      scene="forgot"
      eyebrow="Account recovery"
      title="Forgot your password?"
      description="Enter your email to receive a recovery code."
      footer={<TextLink label="Back to Login" onPress={() => motion.leave(() => router.dismissTo("/login"))} />}
    >
      <Field label="Email address" error={fieldError} placeholder="you@example.com" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} autoComplete="email" keyboardType="email-address" onSubmitEditing={() => void submit()} />
      {error ? <Notice tone="error">{error}</Notice> : null}
      <Button label="Send Code" busy={busy} onPress={() => void submit()} />
    </AuthScreen>
  );
}
