// Shared by email verification and password recovery: a six-digit code and a resend countdown.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Text } from "react-native";
import { secondsLeft } from "@/auth/logic";
import { type } from "@/theme";
import type { AuthMotion } from "./auth-motion";
import { AuthScreen, TextLink } from "./auth-screen";
import type { ReactionEvent } from "./auth-scene-art";
import { CodeInput } from "./code-input";
import { useToast } from "./toast";
import { Button, Notice } from "./ui";

type Props = {
  motion: AuthMotion;
  eyebrow: string;
  title: string;
  lead: string;
  email: string;
  submitLabel: string;
  inputLabel: string;
  resendAt: number;
  initialError?: string;
  greet?: boolean;
  onSubmit: (code: string) => Promise<void>;
  onResend: () => Promise<string>;
  extra?: ReactNode;
  footer: ReactNode;
};

function useNow(until: number) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [until]);
  return now;
}

export function CodeStep({ motion, eyebrow, title, lead, email, submitLabel, inputLabel, resendAt, initialError = "", greet = false, onSubmit, onResend, extra, footer }: Props) {
  const toast = useToast();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError);
  const [reaction, setReaction] = useState<ReactionEvent | null>(greet ? { mood: "happy", id: 1 } : null);
  const count = useRef(1);
  const inFlight = useRef(false);
  const react = (mood: ReactionEvent["mood"]) => setReaction({ mood, id: (count.current += 1) });
  const wait = secondsLeft(resendAt, useNow(resendAt));

  const run = async (task: () => Promise<void>) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      await task();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong.");
      react("sad");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  return (
    <AuthScreen
      motion={motion}
      scene="verify"
      reaction={reaction}
      eyebrow={eyebrow}
      title={title}
      description={<>{lead}{"\n"}<Text style={type.label}>{email}</Text></>}
      footer={footer}
    >
      <CodeInput
        label={inputLabel}
        value={code}
        disabled={busy}
        onChange={(next) => {
          if (next.length > code.length) react("nod");
          setCode(next);
        }}
      />
      <Text style={type.helper}>Code expires in 10 minutes.</Text>
      {error ? <Notice tone="error">{error}</Notice> : null}
      <Button label={submitLabel} busy={busy} disabled={code.length !== 6} onPress={() => void run(() => onSubmit(code))} />
      <TextLink
        label={wait > 0 ? `Resend code in ${wait}s` : "Resend code"}
        disabled={busy || wait > 0}
        onPress={() => void run(async () => {
          const message = await onResend();
          setCode("");
          toast("info", message);
          react("happy");
        })}
      />
      {extra}
    </AuthScreen>
  );
}
