import { useEffect, useRef, useState } from "react";
import { getEcho, getEchoConnectionState, subscribeEchoConnection } from "@/lib/echo";

/**
 * True while the Pusher connection is up (FE-4.2/4.3); the hooks use it to choose between live
 * events and polling. Calling it with `enabled` opens the Echo connection for a logged-in user.
 * Without Pusher configuration it stays false, so polling remains the only delivery.
 */
export function useEchoConnected(enabled = true) {
  const [state, setState] = useState(getEchoConnectionState);

  useEffect(() => {
    if (!enabled) return undefined;
    getEcho();
    setState(getEchoConnectionState());
    return subscribeEchoConnection(() => setState(getEchoConnectionState()));
  }, [enabled]);

  return enabled && state === "connected";
}

/**
 * Subscribe to a private channel's server events: `channelName` without the `private-` prefix
 * (e.g. "conversation.7" or "user.3"), `handlers` = { EventName: (payload) => void }.
 * Uses the latest handlers without re-subscribing, and removes only its own listeners on cleanup
 * (other hooks may listen on the same channel).
 */
export function useEchoChannel(channelName, handlers, enabled = true) {
  const handlersRef = useRef(handlers);
  useEffect(() => {
    handlersRef.current = handlers;
  });

  useEffect(() => {
    if (!enabled || !channelName) return undefined;
    const echo = getEcho();
    if (!echo) return undefined;

    const channel = echo.private(channelName);
    const wired = Object.keys(handlersRef.current ?? {}).map((event) => {
      const listener = (payload) => handlersRef.current?.[event]?.(payload);
      channel.listen(event, listener);
      return [event, listener];
    });

    return () => {
      wired.forEach(([event, listener]) => channel.stopListening(event, listener));
    };
  }, [channelName, enabled]);
}

export default useEchoChannel;
