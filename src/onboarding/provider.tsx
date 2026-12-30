import * as SecureStore from "expo-secure-store";
import { createContext, use, useCallback, useEffect, useState, type ReactNode } from "react";
import { seenFlag } from "./logic";

const flag = seenFlag(SecureStore);

type Onboarding = {
  /** null until the flag has been read. */
  seen: boolean | null;
  finish: () => void;
  /** Development only: show onboarding again at the next log out. */
  reset: () => void;
};

const OnboardingContext = createContext<Onboarding | null>(null);

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [seen, setSeen] = useState<boolean | null>(null);

  useEffect(() => {
    void flag.read().then((value) => setSeen((current) => current ?? value));
  }, []);

  const finish = useCallback(() => {
    setSeen(true);
    void flag.write(true);
  }, []);
  const reset = useCallback(() => {
    setSeen(false);
    void flag.write(false);
  }, []);

  return <OnboardingContext value={{ seen, finish, reset }}>{children}</OnboardingContext>;
}

export function useOnboarding() {
  const value = use(OnboardingContext);
  if (!value) throw new Error("useOnboarding must be used inside OnboardingProvider.");
  return value;
}
