import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { useSession } from "@/auth/session";
import { useToast } from "@/components/toast";
import { ApiError } from "@/lib/api";

const asApiError = (error: unknown) => (error instanceof ApiError ? error : new ApiError("Something went wrong.", -1));

/** Reads a path, and reads it again each time the screen comes back into view. Old data stays on screen. */
export function useResource<T>(path: string) {
  const { request } = useSession();
  const [data, setData] = useState<T>();
  const [error, setError] = useState<ApiError>();
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const turn = ++latest.current;
    try {
      const next = await request<T>(path);
      if (turn !== latest.current) return;
      setData(next);
      setError(undefined);
    } catch (cause) {
      if (turn === latest.current) setError(asApiError(cause));
    }
  }, [path, request]);

  useFocusEffect(useCallback(() => { void reload(); }, [reload]));
  return { data, error, reload };
}

/** One write at a time. The form keeps what was typed when it fails. */
export function useSubmit() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const running = useRef(false);

  async function run(action: () => Promise<void>, success?: string) {
    if (running.current) return false;
    running.current = true;
    setBusy(true);
    setError(undefined);
    try {
      await action();
      if (success) toast("success", success);
      return true;
    } catch (cause) {
      setError(asApiError(cause).message);
      return false;
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  return { busy, error, run, reset: () => setError(undefined) };
}

/** The web routes want the last seen version, so a stale screen cannot overwrite newer data. */
export const ifMatch = (updatedAt: string) => ({ "If-Match": `"${updatedAt}"` });
