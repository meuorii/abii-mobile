import { router } from "expo-router";
import { useRef, useState, type ComponentRef } from "react";
import { TextInput } from "react-native";
import { useAccountFlow } from "@/auth/flow";
import { fieldErrors, validateRegistration, type FieldErrors } from "@/auth/logic";
import { useAuthMotion } from "@/components/auth-motion";
import { AuthScreen, FooterPrompt } from "@/components/auth-screen";
import { Field } from "@/components/form";
import { Button, Notice } from "@/components/ui";
import { ApiError } from "@/lib/api";

export default function RegisterScreen() {
  const { register } = useAccountFlow();
  const motion = useAuthMotion();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [shown, setShown] = useState(false);
  const [typing, setTyping] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState("");
  const emailInput = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);

  const submit = async () => {
    if (busy) return;
    const found = validateRegistration(name, email, password);
    setErrors(found);
    setError("");
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await register(name.trim(), email.trim(), password);
      setBusy(false);
      motion.leave(() => router.push("/verify?from=register"));
    } catch (caught) {
      setErrors(caught instanceof ApiError ? fieldErrors(caught.data) : {});
      setError(caught instanceof Error ? caught.message : "We couldn't create your account.");
      setBusy(false);
    }
  };

  return (
    <AuthScreen
      motion={motion}
      scene="register"
      hidden={typing && !shown}
      eyebrow="Start learning"
      title="Create your account"
      description="Your study space is one step away."
      footer={<FooterPrompt question="Already have an account?" label="Sign in" onPress={() => motion.leave(() => router.replace("/login"))} />}
    >
      <Field label="Your name" error={errors.name} placeholder="Your name" value={name} onChangeText={setName} autoComplete="name" autoCapitalize="words" returnKeyType="next" onSubmitEditing={() => emailInput.current?.focus()} />
      <Field ref={emailInput} label="Email address" error={errors.email} placeholder="you@example.com" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} autoComplete="email" keyboardType="email-address" returnKeyType="next" onSubmitEditing={() => passwordInput.current?.focus()} />
      <Field ref={passwordInput} label="Password" error={errors.password} placeholder="At least 8 characters" value={password} onChangeText={setPassword} reveal={{ shown, toggle: () => setShown((value) => !value) }} autoCapitalize="none" autoCorrect={false} autoComplete="new-password" onFocus={() => setTyping(true)} onBlur={() => setTyping(false)} onSubmitEditing={() => void submit()} />
      {error ? <Notice tone="error">{error}</Notice> : null}
      <Button label="Create Account" busy={busy} onPress={() => void submit()} />
    </AuthScreen>
  );
}
