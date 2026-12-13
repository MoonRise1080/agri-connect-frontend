import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/authContext";
import { getUnreadCount } from "../api";
import { onUnreadChanged } from "../unreadEvents";
import usePolling from "./usePolling";

const POLL_MS = 30_000;

/**
 * The navbar badge (FE-3.3.4, FE-3.7.1): unread messages over all chats, muted and deleted chats
 * not counted (archived ones are; backend BE-3.5). Logged-in users only; polls every 30 s while the
 * tab is visible, and at once when a chat is read (notifyUnreadChanged). Needs no chat keys.
 * → { count (0 until known), refresh }
 */
export default function useUnreadCount() {
  const { isAuthenticated, user } = useAuth();
  const userId = isAuthenticated ? (user?.id ?? null) : null;
  const [count, setCount] = useState(0);
  const latest = useRef(0); // ignores answers that arrive after a newer request or a logout

  const refresh = useCallback(async () => {
    if (!userId) return;
    const request = ++latest.current;
    try {
      const value = await getUnreadCount();
      if (request === latest.current) setCount(value);
    } catch {
      // keep the last count; the next poll tries again
    }
  }, [userId]);

  useEffect(() => {
    latest.current++;
    setCount(0);
    if (!userId) return undefined;
    refresh();
    return onUnreadChanged(refresh);
  }, [userId, refresh]);

  usePolling(refresh, POLL_MS, Boolean(userId));

  return { count, refresh };
}
