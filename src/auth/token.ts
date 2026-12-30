// Reading and writing the login token. Kept free of native imports so it can be tested.

type Store = {
  getItemAsync: (key: string) => Promise<string | null>;
  setItemAsync: (key: string, value: string) => Promise<void>;
  deleteItemAsync: (key: string) => Promise<void>;
};

export const LOGIN_AGAIN = "Please log in again.";
const STUCK = "Abii couldn’t clear the saved login on this phone. Clear the app’s storage in your phone settings, then open it again.";
const CANNOT_SAVE = "Abii couldn’t save your login on this phone. Clear the app’s storage in your phone settings, then try again.";

export class TokenStorageError extends Error {}

/** Android reports a lost or changed Keystore key this way. Other failures may pass, so nothing is deleted for them. */
const cannotDecrypt = (error: unknown) => /could not decrypt|keystore operation failed/i.test(String(error instanceof Error ? error.message : error));

export async function readToken(store: Store, key: string): Promise<{ token: string | null; unreadable: boolean }> {
  try {
    return { token: await store.getItemAsync(key), unreadable: false };
  } catch (error) {
    if (!cannotDecrypt(error)) throw error;
    try {
      await store.deleteItemAsync(key);
    } catch {
      throw new TokenStorageError(STUCK);
    }
    return { token: null, unreadable: true };
  }
}

/** A broken old value can block a new one, so it is removed once and the save tried again. */
export async function saveToken(store: Store, key: string, token: string) {
  try {
    await store.setItemAsync(key, token);
  } catch {
    try {
      await store.deleteItemAsync(key);
      await store.setItemAsync(key, token);
    } catch {
      throw new TokenStorageError(CANNOT_SAVE);
    }
  }
}

export type Restored<User> =
  | { status: "signedIn"; user: User }
  | { status: "signedOut"; notice?: string }
  | { status: "offline"; message: string; storage?: boolean };

/** Where the app starts. Only a rejected or unreadable token is removed; network and server errors keep it. */
export async function restoreSession<User>(store: Store, key: string, fetchUser: (token: string) => Promise<User>, onSignedOut: () => void): Promise<Restored<User>> {
  try {
    const { token, unreadable } = await readToken(store, key);
    if (unreadable) {
      onSignedOut();
      return { status: "signedOut", notice: LOGIN_AGAIN };
    }
    if (!token) return { status: "signedOut" };
    try {
      return { status: "signedIn", user: await fetchUser(token) };
    } catch (error) {
      if ((error as { status?: number } | null)?.status !== 401) throw error;
      try {
        await store.deleteItemAsync(key);
      } catch {
        throw new TokenStorageError(STUCK);
      }
      onSignedOut();
      return { status: "signedOut" };
    }
  } catch (error) {
    return { status: "offline", message: error instanceof Error ? error.message : "Something went wrong.", storage: error instanceof TokenStorageError };
  }
}

/**
 * Keeps the saved value in memory while the app is open, so the phone's secure storage is read only at start.
 * Some emulators can save a value but not decrypt it again, which would sign the person out right after signing in.
 * Nothing extra is written to disk, and the server still checks the token on every request.
 */
export function rememberInMemory(store: Store): Store {
  const values = new Map<string, string>();
  return {
    async getItemAsync(key) {
      const known = values.get(key);
      if (known !== undefined) return known;
      const saved = await store.getItemAsync(key);
      if (saved !== null) values.set(key, saved);
      return saved;
    },
    async setItemAsync(key, value) {
      await store.setItemAsync(key, value);
      values.set(key, value);
    },
    async deleteItemAsync(key) {
      values.delete(key);
      await store.deleteItemAsync(key);
    },
  };
}
