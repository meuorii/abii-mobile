import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { AppState } from "react-native";
import { useSession } from "@/auth/session";

/** Unread count, read again on each visit and when the app comes back. A failure just hides it. */
export function useUnreadCount() {
  const { request } = useSession();
  const [count, setCount] = useState<number | null>(null);

  useFocusEffect(
    useCallback(() => {
      let current = true;
      const read = () => {
        request<{ unreadCount: number }>("/api/notifications/unread-count")
          .then((data) => { if (current) setCount(data.unreadCount); })
          .catch(() => { if (current) setCount(null); });
      };
      read();
      const listener = AppState.addEventListener("change", (state) => { if (state === "active") read(); });
      return () => {
        current = false;
        listener.remove();
      };
    }, [request]),
  );

  return count;
}
