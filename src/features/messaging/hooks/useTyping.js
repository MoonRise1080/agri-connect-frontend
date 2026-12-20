import { useCallback, useEffect, useRef, useState } from "react";
import { getEcho } from "@/lib/echo";
import { useEchoConnected } from "./useEcho";

/** One client-typing whisper every 5 s while typing (FE-4.5; owner 2026-12-20). */
export const TYPING_THROTTLE_MS = 5000;
/** The other user's animated typing bubble stays for 5 s after their last whisper. */
export const TYPING_TTL_MS = 5000;

/**
 * Typing indicator over Pusher client events (whispers) on `private-conversation.{id}` (FE-4.5,
 * backend decision B1): `channel.whisper("typing", { user_id })` → wire event `client-typing`.
 * Nothing is stored or sent to the API, and only the two participants can whisper on the channel.
 *
 * Timing (owner 2026-12-20): a whisper goes out at most once every 5 s while the user is typing;
 * the receiver keeps `typing` true for 5 s after the last whisper, showing the animated bubble.
 * If the other person's message arrives sooner (their newest message id changes), `typing` turns
 * false at once so the message takes the bubble's place; if they keep typing, the next whisper
 * shows the bubble again. `lastOtherMessageId` is that newest incoming message id from the thread.
 *
 * → { typing: boolean (the other person is typing), notifyTyping(): call on text input }.
 * Best effort: without Pusher (or while the subscription is not active) notifyTyping does nothing.
 */
export default function useTyping(conversationId, myUserId, enabled = true, lastOtherMessageId = null) {
  const active = Boolean(enabled && conversationId && myUserId);
  const live = useEchoConnected(active);
  const [typing, setTyping] = useState(false);
  const channelRef = useRef(null);
  const stopTimer = useRef(null);
  const lastSent = useRef(0);

  useEffect(() => {
    setTyping(false);
    clearTimeout(stopTimer.current);
    lastSent.current = 0;
    if (!active) return undefined;

    const echo = getEcho();
    if (!echo) return undefined;
    const channel = echo.private(`conversation.${conversationId}`);
    channelRef.current = channel;

    const onTyping = (payload) => {
      const from = payload?.user_id;
      if (!from || String(from) === String(myUserId)) return;
      setTyping(true);
      clearTimeout(stopTimer.current);
      stopTimer.current = setTimeout(() => setTyping(false), TYPING_TTL_MS);
    };
    channel.listenForWhisper("typing", onTyping);

    return () => {
      channel.stopListeningForWhisper("typing", onTyping);
      if (channelRef.current === channel) channelRef.current = null;
      clearTimeout(stopTimer.current);
    };
  }, [active, conversationId, myUserId]);

  // The other person's message replaces the typing bubble straight away (even inside the 5 s).
  useEffect(() => {
    if (lastOtherMessageId === null || lastOtherMessageId === undefined) return;
    setTyping(false);
    clearTimeout(stopTimer.current);
  }, [lastOtherMessageId]);

  const notifyTyping = useCallback(() => {
    if (!active || !live) return;
    const channel = channelRef.current;
    if (!channel) return;
    // Pusher only sends client events once the channel subscription is active.
    if (channel.subscription && !channel.subscription.subscribed) return;
    const now = Date.now();
    if (now - lastSent.current < TYPING_THROTTLE_MS) return;
    lastSent.current = now;
    try {
      channel.whisper("typing", { user_id: myUserId });
    } catch {
      // Typing is best effort: the message itself still goes through the API.
    }
  }, [active, live, myUserId]);

  return { typing, notifyTyping };
}
