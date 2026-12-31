// The steps between typing an email and being signed in. Tickets stay in memory only, never in a URL or on disk.
import { createContext, use, useState, type ReactNode } from "react";
import { api, ApiError } from "@/lib/api";
import { pendingVerification, type Pending, type Consent } from "./logic";
import { useSession, type User } from "./session";

const RESEND_AFTER = 60_000;

type Verification = Pending & { email: string; resendAt: number };
type Recovery = { email: string; resendAt: number; ticket?: string };

type Flow = {
  verification: Verification | null;
  recovery: Recovery | null;
  /** "verify" means the email still needs its code. Signing in changes the session instead. */
  login: (email: string, password: string) => Promise<"signedIn" | "verify">;
  register: (name: string, email: string, password: string, consent: Consent) => Promise<void>;
  verifyEmail: (code: string) => Promise<void>;
  resendVerification: () => Promise<string>;
  requestRecovery: (email: string) => Promise<void>;
  resendRecovery: () => Promise<string>;
  verifyRecovery: (code: string) => Promise<void>;
  resetPassword: (password: string, confirmPassword: string) => Promise<void>;
};

const FlowContext = createContext<Flow | null>(null);
const post = <T,>(path: string, body: unknown) => api<T>(`/api/auth/mobile/${path}`, { method: "POST", body });

/** When the server asks to wait, it says for how long. */
function waitFrom(error: unknown) {
  if (!(error instanceof ApiError) || error.status !== 429) return null;
  const seconds = (error.data as { retryAfter?: unknown } | null | undefined)?.retryAfter;
  return typeof seconds === "number" ? Date.now() + seconds * 1000 : null;
}

export function AccountFlowProvider({ children }: { children: ReactNode }) {
  const { signIn, accept } = useSession();
  const [verification, setVerification] = useState<Verification | null>(null);
  const [recovery, setRecovery] = useState<Recovery | null>(null);

  function startVerification(pending: Pending, email: string) {
    setVerification({ ...pending, email: email.trim().toLowerCase(), resendAt: pending.sent ? Date.now() + RESEND_AFTER : 0 });
  }

  async function login(email: Parameters<Flow["login"]>[0], password: Parameters<Flow["login"]>[1]): ReturnType<Flow["login"]> {
    try {
      await signIn(email, password);
      return "signedIn";
    } catch (error) {
      const pending = error instanceof ApiError ? pendingVerification(error.data, error.status) : null;
      if (!pending) throw error;
      startVerification(pending, email);
      return "verify";
    }
  }

  async function register(name: Parameters<Flow["register"]>[0], email: Parameters<Flow["register"]>[1], password: Parameters<Flow["register"]>[2], consent: Parameters<Flow["register"]>[3]): ReturnType<Flow["register"]> {
    let pending: Pending | null;
    try {
      pending = pendingVerification(await post("register", { name, email, password, ...consent }), 201);
      if (!pending) throw new ApiError("The server sent an unexpected response.", 201);
    } catch (error) {
      // The account can exist even when the email could not be sent.
      pending = error instanceof ApiError ? pendingVerification(error.data, error.status) : null;
      if (!pending) throw error;
    }
    startVerification(pending, email);
  }

  async function verifyEmail(code: Parameters<Flow["verifyEmail"]>[0]): ReturnType<Flow["verifyEmail"]> {
    const { token, user } = await post<{ token: string; user: User }>("verify-email", { ticket: verification?.ticket, code });
    await accept(token, user);
  }

  async function resendVerification(): ReturnType<Flow["resendVerification"]> {
    try {
      const { message, ticket } = await post<{ message: string; ticket?: string }>("verify-email/resend", { ticket: verification?.ticket });
      setVerification((old) => old && { ...old, ticket: ticket ?? old.ticket, sent: true, resendAt: Date.now() + RESEND_AFTER });
      return message;
    } catch (error) {
      const resendAt = waitFrom(error);
      if (resendAt) setVerification((old) => old && { ...old, resendAt });
      throw error;
    }
  }

  async function requestRecovery(email: Parameters<Flow["requestRecovery"]>[0]): ReturnType<Flow["requestRecovery"]> {
    await post("forgot-password", { email });
    setRecovery({ email: email.trim().toLowerCase(), resendAt: Date.now() + RESEND_AFTER });
  }

  async function resendRecovery(): ReturnType<Flow["resendRecovery"]> {
    try {
      const { message } = await post<{ message: string }>("forgot-password/resend", { email: recovery?.email });
      setRecovery((old) => old && { ...old, resendAt: Date.now() + RESEND_AFTER });
      return message;
    } catch (error) {
      const resendAt = waitFrom(error);
      if (resendAt) setRecovery((old) => old && { ...old, resendAt });
      throw error;
    }
  }

  async function verifyRecovery(code: Parameters<Flow["verifyRecovery"]>[0]): ReturnType<Flow["verifyRecovery"]> {
    const { ticket } = await post<{ ticket: string }>("forgot-password/verify", { email: recovery?.email, code });
    setRecovery((old) => old && { ...old, ticket });
  }

  async function resetPassword(password: Parameters<Flow["resetPassword"]>[0], confirmPassword: Parameters<Flow["resetPassword"]>[1]): ReturnType<Flow["resetPassword"]> {
    await post("forgot-password/reset", { ticket: recovery?.ticket, password, confirmPassword });
  }

  return (
    <FlowContext value={{ verification, recovery, login, register, verifyEmail, resendVerification, requestRecovery, resendRecovery, verifyRecovery, resetPassword }}>
      {children}
    </FlowContext>
  );
}

export function useAccountFlow() {
  const flow = use(FlowContext);
  if (!flow) throw new Error("useAccountFlow must be used inside AccountFlowProvider.");
  return flow;
}
