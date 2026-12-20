import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useEchoChannel, useEchoConnected } from "@/features/messaging/hooks/useEcho";
import { disconnectEcho } from "@/lib/echo";
import { setToken } from "@/lib/session";
import { instances, resetPusher } from "../fakePusher";

vi.mock("pusher-js", () => import("../fakePusher.js"));

describe("FE-4.2/FE-4.3 useEcho hooks", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_PUSHER_APP_KEY", "test-key");
    vi.stubEnv("VITE_PUSHER_APP_CLUSTER", "ap2");
    setToken("jwt-token-1");
    resetPusher();
  });

  afterEach(() => {
    disconnectEcho();
    resetPusher();
    vi.unstubAllEnvs();
  });

  it("useEchoConnected opens the Echo connection when enabled and follows the Pusher state", () => {
    const { result, rerender } = renderHook(({ enabled }) => useEchoConnected(enabled), {
      initialProps: { enabled: true },
    });
    expect(instances).toHaveLength(1);
    const pusher = instances[0];
    expect(result.current).toBe(false);

    act(() => pusher.setState("connected"));
    expect(result.current).toBe(true);

    act(() => pusher.setState("unavailable"));
    expect(result.current).toBe(false);

    act(() => pusher.setState("connected"));
    expect(result.current).toBe(true);

    rerender({ enabled: false });
    expect(result.current).toBe(false);
  });

  it("useEchoConnected stays false (polling fallback) when Pusher is not configured", () => {
    vi.stubEnv("VITE_PUSHER_APP_KEY", "");
    vi.stubEnv("VITE_PUSHER_APP_CLUSTER", "");

    const { result } = renderHook(() => useEchoConnected(true));
    expect(result.current).toBe(false);
    expect(instances).toHaveLength(0);
  });

  it("useEchoChannel listens on a private channel, calls the latest handler and cleans up", () => {
    const received = [];
    const { rerender, unmount } = renderHook(
      ({ handler, enabled }) => useEchoChannel("conversation.7", { MessageSent: handler }, enabled),
      { initialProps: { handler: (payload) => received.push(["first", payload]), enabled: true } },
    );
    const pusher = instances[0];
    const subscription = pusher.subscription("private-conversation.7");
    expect(subscription).not.toBeNull();

    // Events use the raw wire name (no Echo namespace): the backend uses broadcastAs().
    expect(subscription.listeners.get("MessageSent")?.size).toBe(1);
    expect(subscription.listeners.get("App\\Events\\MessageSent")).toBeUndefined();

    act(() => pusher.emit("private-conversation.7", "MessageSent", { message: { id: 1 } }));
    expect(received).toEqual([["first", { message: { id: 1 } }]]);

    rerender({ handler: (payload) => received.push(["second", payload]), enabled: true });
    act(() => pusher.emit("private-conversation.7", "MessageSent", { message: { id: 2 } }));
    expect(received[1]).toEqual(["second", { message: { id: 2 } }]);

    unmount();
    expect(subscription.listeners.get("MessageSent")?.size ?? 0).toBe(0);
  });

  it("useEchoChannel does not subscribe while disabled", () => {
    const { unmount } = renderHook(() => useEchoChannel("user.1", { ConversationUpdated: vi.fn() }, false));
    expect(instances).toHaveLength(0);
    unmount();
  });
});
