import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/authContext";
import { getUnreadCount } from "../api";
import { onUnreadChanged } from "../unreadEvents";
import { useEchoChannel, useEchoConnected } from "./useEcho";
import usePolling from "./usePolling";

const POLL_MS = 30_000;

/**
 * The navbar badge (FE-3.3.4, FE-3.7.1): unread messages over all chats, muted and deleted chats
 * not counted (archived ones are; backend BE-3.5). Logged-in users only. Needs no chat keys.
 *
 * Real-time (FE-4.4): while Pusher is connected, `ConversationUpdated` on `private-user.{id}`
 * carries this user's new navbar total (`unread_count`), so the badge updates instantly and the
 * 30 s polling is only the fallback when Pusher is unreachable or not configured. The hook
 * refreshes once when the connection comes up, and when `notifyUnreadChanged()` fires locally
 * (reading, deleting or muting a chat).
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

  const live = useEchoConnected(Boolean(userId));
  const onConversationUpdated = useCallback(
    (payload) => {
      if (typeof payload?.unread_count === "number") {
        latest.current++; // ignore older GET answers still in flight
        setCount(payload.unread_count);
        return;
      }
      refresh();
    },
    [refresh],
  );
  useEchoChannel(
    userId ? `user.${userId}` : null,
    { ConversationUpdated: onConversationUpdated },
    Boolean(userId),
  );

  // Catch up once when the Pusher connection comes up (events may have been missed while connecting).
  const wasLive = useRef(live);
  useEffect(() => {
    if (live && !wasLive.current && userId) refresh();
    wasLive.current = live;
  }, [live, userId, refresh]);

  usePolling(refresh, POLL_MS, Boolean(userId) && !live);

  return { count, refresh };
}
