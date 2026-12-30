import * as SecureStore from "expo-secure-store";
import { useEffect, useState } from "react";
import { readPrefs, type Prefs } from "./logic";

const KEY = "abii.quiz";

/** Auto-submit and auto-next, remembered on this phone. */
export function usePrefs() {
  const [prefs, setPrefs] = useState<Prefs>(() => readPrefs(null));
  useEffect(() => {
    void SecureStore.getItemAsync(KEY).then((saved) => setPrefs(readPrefs(saved))).catch(() => undefined);
  }, []);
  function save(change: Partial<Prefs>) {
    const next = { ...prefs, ...change };
    setPrefs(next);
    void SecureStore.setItemAsync(KEY, JSON.stringify(next)).catch(() => undefined);
  }
  return [prefs, save] as const;
}
