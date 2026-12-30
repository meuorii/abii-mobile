// When onboarding shows. No native imports, so it can be tested.
export type Status = "loading" | "signedOut" | "offline" | "signedIn";

/** Signed out, not seen yet, and not here because a saved login was lost. */
export const needsOnboarding = (status: Status, lostLogin: boolean, seen: boolean | null) =>
  status === "signedOut" && !lostLogin && seen === false;

/** Someone who has used the app already should not be introduced to it later. */
export const hasUsedApp = (status: Status, lostLogin: boolean) => status === "signedIn" || lostLogin;

type Store = { getItemAsync: (key: string) => Promise<string | null>; setItemAsync: (key: string, value: string) => Promise<void> };

/** Not a secret, and kept apart from the session token. A storage failure never blocks the app. */
export function seenFlag(store: Store, key = "abii.onboarded") {
  let memory: boolean | undefined;
  return {
    async read() {
      if (memory !== undefined) return memory;
      try {
        const saved = (await store.getItemAsync(key)) === "1";
        // Something may have been written while this was reading.
        return memory ?? saved;
      } catch {
        return memory ?? false;
      }
    },
    async write(seen: boolean) {
      memory = seen;
      try {
        await store.setItemAsync(key, seen ? "1" : "0");
      } catch {
        // Kept in memory while the app is open.
      }
    },
  };
}
