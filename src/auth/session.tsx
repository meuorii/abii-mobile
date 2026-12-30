import * as SecureStore from "expo-secure-store";
import { createContext, use, useCallback, useEffect, useState, type ReactNode } from "react";
import { api, ApiError, type RequestOptions } from "@/lib/api";
import { clearCache } from "@/lib/cache";
import { LOGIN_AGAIN, readToken, rememberInMemory, restoreSession, saveToken } from "./token";

const TOKEN_KEY = "abii.session";
const tokens = rememberInMemory(SecureStore);
export type User = { name: string; email: string };
type State =
  | { status: "loading" }
  | { status: "signedOut"; notice?: string }
  | { status: "offline"; message: string; storage?: boolean }
  | { status: "signedIn"; user: User };

type Session = {
  state: State;
  signIn: (email: string, password: string) => Promise<void>;
  /** Stores a token the server just issued, for example after verifying an email. */
  accept: (token: string, user: User) => Promise<void>;
  signOut: () => Promise<void>;
  /** Drops the local token when the server already ended the session. */
  forget: () => Promise<void>;
  rename: (name: string) => void;
  /** A signed-in request. A rejected token ends the session. */
  request: <T>(path: string, options?: Omit<RequestOptions, "token">) => Promise<T>;
  restore: () => Promise<void>;
};

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ status: "loading" });

  const load = useCallback(async () => {
    setState(await restoreSession(tokens, TOKEN_KEY, async (token) => (await api<{ user: User }>("/api/auth/mobile/me", { token })).user, clearCache));
  }, []);

  useEffect(() => {
    // State is only set after the stored token has been read.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const restore = useCallback(async () => {
    setState({ status: "loading" });
    await load();
  }, [load]);

  const accept = useCallback(async (token: string, user: User) => {
    clearCache();
    await saveToken(tokens, TOKEN_KEY, token);
    setState({ status: "signedIn", user });
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const { token, user } = await api<{ token: string; user: User }>("/api/auth/mobile/login", { method: "POST", body: { email, password } });
    await accept(token, user);
  }, [accept]);

  const signOut = useCallback(async () => {
    const { token } = await readToken(tokens, TOKEN_KEY);
    // Throws when the server can't confirm, so the person knows to retry.
    if (token) await api("/api/auth/mobile/logout", { method: "POST", token });
    await tokens.deleteItemAsync(TOKEN_KEY);
    clearCache();
    setState({ status: "signedOut" });
  }, []);

  const forget = useCallback(async () => {
    await tokens.deleteItemAsync(TOKEN_KEY);
    clearCache();
    setState({ status: "signedOut" });
  }, []);

  const rename = useCallback((name: string) => {
    setState((current) => (current.status === "signedIn" ? { ...current, user: { ...current.user, name } } : current));
  }, []);

  const request = useCallback(async <T,>(path: string, options?: Omit<RequestOptions, "token">) => {
    const { token, unreadable } = await readToken(tokens, TOKEN_KEY);
    if (unreadable) {
      clearCache();
      setState({ status: "signedOut", notice: LOGIN_AGAIN });
      throw new ApiError(LOGIN_AGAIN, 401);
    }
    try {
      return await api<T>(path, { ...options, token: token ?? undefined });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        await tokens.deleteItemAsync(TOKEN_KEY);
        clearCache();
        setState({ status: "signedOut" });
      }
      throw error;
    }
  }, []);

  return <SessionContext value={{ state, signIn, accept, signOut, forget, rename, request, restore }}>{children}</SessionContext>;
}

export function useSession() {
  const session = use(SessionContext);
  if (!session) throw new Error("useSession must be used inside SessionProvider.");
  return session;
}
