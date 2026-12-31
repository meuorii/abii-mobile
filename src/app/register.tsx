import { router } from "expo-router";
import { useRef, useState, type ComponentRef } from "react";
import { TextInput } from "react-native";
import { useAccountFlow } from "@/auth/flow";
import { fieldErrors, validateConsent, validateRegistration, type Consent, type FieldErrors } from "@/auth/logic";
import { useAuthMotion } from "@/components/auth-motion";
import { AuthScreen, FooterPrompt } from "@/components/auth-screen";
import { ConsentFields } from "@/components/consent-fields";
import { Field } from "@/components/form";
import { BottomSheet } from "@/components/bottom-sheet";
import { Button, Notice } from "@/components/ui";
import { ApiError } from "@/lib/api";

export default function RegisterScreen() {
  const { register } = useAccountFlow();
  const motion = useAuthMotion();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [consent, setConsent] = useState<Consent>({ ageGroup: "", acceptTerms: false, guardianConfirmed: false });
  const [asking, setAsking] = useState(false);
  const [shown, setShown] = useState(false);
  const [typing, setTyping] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState("");
  const emailInput = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);

  /** The form is checked first, then the sheet asks for age and agreement. */
  const submit = () => {
    if (busy) return;
    const found = validateRegistration(name, email, password);
    setErrors(found);
    setError("");
    if (!Object.keys(found).length) setAsking(true);
  };

  const create = async () => {
    if (busy) return;
    const found = validateConsent(consent);
    setErrors(found);
    setError("");
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await register(name.trim(), email.trim(), password, consent);
      setBusy(false);
      setAsking(false);
      motion.leave(() => router.push("/verify?from=register"));
    } catch (caught) {
      const fields = caught instanceof ApiError ? fieldErrors(caught.data) : {};
      setErrors(fields);
      setError(caught instanceof Error ? caught.message : "We couldn't create your account.");
      // Anything that is not about consent is fixed on the form behind the sheet.
      if (!fields.ageGroup && !fields.acceptTerms && !fields.guardianConfirmed) setAsking(false);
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
      <Field ref={passwordInput} label="Password" error={errors.password} placeholder="At least 8 characters" value={password} onChangeText={setPassword} reveal={{ shown, toggle: () => setShown((value) => !value) }} autoCapitalize="none" autoCorrect={false} autoComplete="new-password" onFocus={() => setTyping(true)} onBlur={() => setTyping(false)} onSubmitEditing={submit} />
      {error ? <Notice tone="error">{error}</Notice> : null}
      <Button label="Create Account" busy={busy} onPress={submit} />
      <BottomSheet visible={asking} title="Before we create it" description="Abii is for ages 13 and up." onClose={() => !busy && setAsking(false)}
        footer={<>
          <Button label="Agree and create" busy={busy} onPress={() => void create()} />
          <Button label="Cancel" variant="ghost" disabled={busy} onPress={() => setAsking(false)} />
        </>}>
        <ConsentFields value={consent} change={setConsent} errors={errors} />
      </BottomSheet>
    </AuthScreen>
  );
}
