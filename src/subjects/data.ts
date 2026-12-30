import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSession } from "@/auth/session";
import { useToast } from "@/components/toast";
import { ApiError } from "@/lib/api";
import { cached, load } from "@/lib/cache";

const asApiError = (error: unknown) => (error instanceof ApiError ? error : new ApiError("Something went wrong.", -1));

/** Reads a path, and reads it again each time the screen comes back into view. Old or cached data stays on screen. */
export function useResource<T>(path: string) {
  const { request } = useSession();
  const [fresh, setData] = useState<{ path: string; value: T }>();
  const [error, setError] = useState<ApiError>();
  const latest = useRef(0);

  const read = useCallback(async (again: boolean) => {
    const turn = ++latest.current;
    try {
      const next = await load(path, () => request<T>(path), again);
      if (turn !== latest.current) return;
      setData({ path, value: next });
      setError(undefined);
    } catch (cause) {
      if (turn === latest.current) setError(asApiError(cause));
    }
  }, [path, request]);

  const reload = useCallback(() => read(true), [read]);

  // On mount too: the first screen after the splash can miss its first focus event, and would
  // then wait until the learner left and came back. Both calls share one request.
  useEffect(() => {
    // State is only set after the reply arrives.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void read(false);
  }, [read]);
  useFocusEffect(useCallback(() => { void read(false); }, [read]));
  // This path's own reply, else what another screen already read, else the previous path's.
  const data = fresh?.path === path ? fresh.value : (cached<T>(path) ?? fresh?.value);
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
