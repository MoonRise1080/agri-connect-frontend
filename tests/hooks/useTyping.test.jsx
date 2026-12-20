import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import useTyping from "@/features/messaging/hooks/useTyping";
import { disconnectEcho } from "@/lib/echo";
import { setToken } from "@/lib/session";
import { instances, resetPusher } from "../fakePusher";

vi.mock("pusher-js", () => import("../fakePusher.js"));

describe("FE-4.5 typing indicator (Pusher client events / whispers)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubEnv("VITE_PUSHER_APP_KEY", "test-key");
    vi.stubEnv("VITE_PUSHER_APP_CLUSTER", "ap2");
    setToken("jwt-token-1");
    resetPusher();
  });

  afterEach(() => {
    vi.useRealTimers();
    disconnectEcho();
    resetPusher();
    vi.unstubAllEnvs();
  });

  it("shows typing for the other user for 5 s after their last whisper; own and malformed whispers are ignored", () => {
    const { result, unmount } = renderHook(() => useTyping(7, 1, true));
    const pusher = instances[0];
    act(() => pusher.setState("connected"));
    expect(pusher.subscription("private-conversation.7")).not.toBeNull();

    act(() => pusher.emitWhisper("private-conversation.7", "typing", { user_id: 2 }));
    expect(result.current.typing).toBe(true);

    // Another whisper keeps it visible; the 5 s timer restarts.
    act(() => vi.advanceTimersByTime(3000));
    expect(result.current.typing).toBe(true);
    act(() => pusher.emitWhisper("private-conversation.7", "typing", { user_id: 2 }));
    act(() => vi.advanceTimersByTime(4999));
    expect(result.current.typing).toBe(true);
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.typing).toBe(false);

    // Own whispers and payloads without a user_id never show the indicator.
    act(() => pusher.emitWhisper("private-conversation.7", "typing", { user_id: 1 }));
    expect(result.current.typing).toBe(false);
    act(() => pusher.emitWhisper("private-conversation.7", "typing", {}));
    expect(result.current.typing).toBe(false);
    act(() => pusher.emitWhisper("private-conversation.7", "typing", null));
    expect(result.current.typing).toBe(false);

    unmount();
  });

  it("whispers { user_id } as client-typing, throttled to once every 5 s", () => {
    const { result } = renderHook(() => useTyping(7, 1, true));
    const pusher = instances[0];
    act(() => pusher.setState("connected"));

    act(() => result.current.notifyTyping());
    act(() => result.current.notifyTyping());
    expect(pusher.whispers("private-conversation.7")).toEqual([
      { channel: "private-conversation.7", event: "client-typing", data: { user_id: 1 } },
    ]);

    act(() => vi.advanceTimersByTime(4999));
    act(() => result.current.notifyTyping());
    expect(pusher.whispers("private-conversation.7")).toHaveLength(1);

    // Still typing after 5 s: polling (a new client-typing whisper) is done again.
    act(() => vi.advanceTimersByTime(1));
    act(() => result.current.notifyTyping());
    expect(pusher.whispers("private-conversation.7")).toHaveLength(2);
    expect(pusher.whispers("private-conversation.7")[1].data).toEqual({ user_id: 1 });
  });

  it("hides the bubble at once when the other user's message arrives within the 5 s, and shows it again if they keep typing", () => {
    const { result, rerender } = renderHook(
      ({ lastOtherMessageId }) => useTyping(7, 1, true, lastOtherMessageId),
      { initialProps: { lastOtherMessageId: 9 } },
    );
    const pusher = instances[0];
    act(() => pusher.setState("connected"));

    act(() => pusher.emitWhisper("private-conversation.7", "typing", { user_id: 2 }));
    expect(result.current.typing).toBe(true);

    // A new message from the other user arrives: the animation disappears and the message is shown.
    rerender({ lastOtherMessageId: 10 });
    expect(result.current.typing).toBe(false);
    act(() => vi.advanceTimersByTime(5000));
    expect(result.current.typing).toBe(false);

    // They are still typing afterwards: the next whisper shows the bubble again.
    act(() => pusher.emitWhisper("private-conversation.7", "typing", { user_id: 2 }));
    expect(result.current.typing).toBe(true);
  });

  it("never whispers while the connection is down, the subscription is not active, or typing is disabled", () => {
    const { result, rerender } = renderHook(
      ({ enabled }) => useTyping(7, 1, enabled),
      { initialProps: { enabled: true } },
    );
    const pusher = instances[0];

    // Pusher is still connecting: no whisper.
    act(() => result.current.notifyTyping());
    expect(pusher.whispers("private-conversation.7")).toEqual([]);

    act(() => pusher.setState("connected"));
    // A real subscription isn't active until Pusher confirms it.
    const subscription = pusher.subscription("private-conversation.7");
    subscription.subscribed = false;
    act(() => result.current.notifyTyping());
    expect(pusher.whispers("private-conversation.7")).toEqual([]);

    subscription.subscribed = true;
    rerender({ enabled: false });
    act(() => result.current.notifyTyping());
    expect(pusher.whispers("private-conversation.7")).toEqual([]);
  });

  it("resets and moves the listener when the open chat changes", () => {
    const { result, rerender } = renderHook(({ id }) => useTyping(id, 1, true), {
      initialProps: { id: 7 },
    });
    const pusher = instances[0];
    act(() => pusher.setState("connected"));

    act(() => pusher.emitWhisper("private-conversation.7", "typing", { user_id: 2 }));
    expect(result.current.typing).toBe(true);

    rerender({ id: 8 });
    expect(result.current.typing).toBe(false);
    expect(pusher.subscription("private-conversation.7").listeners.get("client-typing")?.size ?? 0).toBe(0);
    expect(pusher.subscription("private-conversation.8")).not.toBeNull();

    act(() => pusher.emitWhisper("private-conversation.8", "typing", { user_id: 2 }));
    expect(result.current.typing).toBe(true);

    // The whisper throttle starts fresh for the new chat.
    act(() => result.current.notifyTyping());
    expect(pusher.whispers("private-conversation.8")).toEqual([
      { channel: "private-conversation.8", event: "client-typing", data: { user_id: 1 } },
    ]);
  });
});
