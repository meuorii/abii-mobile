import { Redirect, router } from "expo-router";
import { useRef, useState, type ComponentRef } from "react";
import { TextInput } from "react-native";
import { useAccountFlow } from "@/auth/flow";
import { validateNewPassword, type FieldErrors } from "@/auth/logic";
import { useAuthMotion } from "@/components/auth-motion";
import { AuthScreen, TextLink } from "@/components/auth-screen";
import { Field } from "@/components/form";
import { useToast } from "@/components/toast";
import { Button, Notice } from "@/components/ui";

export default function ResetScreen() {
  const { recovery, resetPassword } = useAccountFlow();
  const toast = useToast();
  const motion = useAuthMotion();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [shown, setShown] = useState(false);
  const [typing, setTyping] = useState<"password" | "confirm" | null>(null);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState("");
  const confirmInput = useRef<ComponentRef<typeof TextInput>>(null);
  if (!recovery?.ticket) return <Redirect href="/forgot" />;

  const submit = async () => {
    if (busy) return;
    const found = validateNewPassword(password, confirm);
    setErrors(found);
    setError("");
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await resetPassword(password, confirm);
      toast("success", "Your password has been changed. Please sign in again.");
      motion.leave(() => router.dismissTo("/login"));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "We couldn't update your password.");
      setBusy(false);
    }
  };

  const reveal = { shown, toggle: () => setShown((value) => !value) };
  const blur = () => setTyping(null);
  return (
    <AuthScreen
      motion={motion}
      scene="forgot"
      hidden={typing !== null && !shown}
      eyebrow="Account recovery"
      title="Create a new password"
      description="Choose a new password for your account."
      footer={<TextLink label="Back to Login" onPress={() => motion.leave(() => router.dismissTo("/login"))} />}
    >
      <Field label="New password" error={errors.password} placeholder="At least 8 characters" value={password} onChangeText={setPassword} reveal={reveal} autoCapitalize="none" autoCorrect={false} autoComplete="new-password" returnKeyType="next" onFocus={() => setTyping("password")} onBlur={blur} onSubmitEditing={() => confirmInput.current?.focus()} />
      <Field ref={confirmInput} label="Confirm new password" error={errors.confirm} placeholder="Type it again" value={confirm} onChangeText={setConfirm} reveal={reveal} autoCapitalize="none" autoCorrect={false} autoComplete="new-password" onFocus={() => setTyping("confirm")} onBlur={blur} onSubmitEditing={() => void submit()} />
      {error ? <Notice tone="error">{error}</Notice> : null}
      {error.includes("reset session expired") ? <TextLink label="Request a new code" onPress={() => motion.leave(() => router.dismissTo("/forgot"))} /> : null}
      <Button label="Reset Password" busy={busy} onPress={() => void submit()} />
    </AuthScreen>
  );
}
