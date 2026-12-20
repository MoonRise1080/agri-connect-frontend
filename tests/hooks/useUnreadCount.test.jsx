import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import useUnreadCount from "@/features/messaging/hooks/useUnreadCount";
import { disconnectEcho } from "@/lib/echo";
import { setToken } from "@/lib/session";
import { instances, resetPusher } from "../fakePusher";

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  getUnreadCount: vi.fn(),
  polling: { task: null, enabled: false, intervalMs: null },
}));

vi.mock("@/context/authContext", () => ({ useAuth: mocks.useAuth }));
vi.mock("@/features/messaging/api", () => ({ getUnreadCount: mocks.getUnreadCount }));
vi.mock("@/features/messaging/hooks/usePolling", () => ({
  default: (task, intervalMs, enabled) => {
    mocks.polling.task = task;
    mocks.polling.intervalMs = intervalMs;
    mocks.polling.enabled = enabled;
  },
}));
vi.mock("pusher-js", () => import("../fakePusher.js"));

describe("FE-4.4 useUnreadCount", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_PUSHER_APP_KEY", "test-key");
    vi.stubEnv("VITE_PUSHER_APP_CLUSTER", "ap2");
    setToken("jwt-token-1");
    resetPusher();
    mocks.useAuth.mockReset();
    mocks.getUnreadCount.mockReset();
    mocks.useAuth.mockReturnValue({ isAuthenticated: true, user: { id: 1 } });
    mocks.getUnreadCount.mockResolvedValue(4);
    mocks.polling.task = null;
    mocks.polling.enabled = false;
    mocks.polling.intervalMs = null;
  });

  afterEach(() => {
    disconnectEcho();
    resetPusher();
    vi.unstubAllEnvs();
  });

  it("polls every 30 s as the fallback, then uses ConversationUpdated totals while Pusher is connected", async () => {
    const { result } = renderHook(() => useUnreadCount());
    await waitFor(() => expect(result.current.count).toBe(4));
    expect(mocks.polling.intervalMs).toBe(30000);
    expect(mocks.polling.enabled).toBe(true);

    // Pusher not connected yet: the normal polling task still works.
    await act(async () => {
      await mocks.polling.task();
    });
    expect(mocks.getUnreadCount).toHaveBeenCalledTimes(2);

    const pusher = instances[0];
    expect(pusher.subscription("private-user.1")).not.toBeNull();

    act(() => pusher.setState("connected"));
    expect(mocks.polling.enabled).toBe(false);
    await waitFor(() => expect(mocks.getUnreadCount).toHaveBeenCalledTimes(3)); // catch up once on connect

    act(() =>
      pusher.emit("private-user.1", "ConversationUpdated", {
        conversation_id: 5,
        reason: "message_sent",
        unread_count: 7,
      }),
    );
    expect(result.current.count).toBe(7);
    // The badge updates straight from the payload; no extra API request.
    expect(mocks.getUnreadCount).toHaveBeenCalledTimes(3);

    // Connection lost: fallback polling is enabled again.
    act(() => pusher.setState("unavailable"));
    expect(mocks.polling.enabled).toBe(true);
  });

  it("keeps polling when Pusher is not configured (no keys)", async () => {
    vi.stubEnv("VITE_PUSHER_APP_KEY", "");
    vi.stubEnv("VITE_PUSHER_APP_CLUSTER", "");

    const { result } = renderHook(() => useUnreadCount());
    await waitFor(() => expect(result.current.count).toBe(4));
    expect(instances).toHaveLength(0);
    expect(mocks.polling.enabled).toBe(true);

    await act(async () => {
      await mocks.polling.task();
    });
    expect(mocks.getUnreadCount).toHaveBeenCalledTimes(2);
  });

  it("refreshes from the API if a ConversationUpdated event carries no unread_count", async () => {
    const { result } = renderHook(() => useUnreadCount());
    await waitFor(() => expect(result.current.count).toBe(4));
    const pusher = instances[0];
    act(() => pusher.setState("connected"));
    await waitFor(() => expect(mocks.getUnreadCount).toHaveBeenCalledTimes(2)); // initial + catch up

    mocks.getUnreadCount.mockResolvedValue(1);
    act(() =>
      pusher.emit("private-user.1", "ConversationUpdated", {
        conversation_id: 5,
        reason: "state_changed",
      }),
    );
    await waitFor(() => expect(result.current.count).toBe(1));
    expect(mocks.getUnreadCount).toHaveBeenCalledTimes(3);
  });

  it("does nothing for guests", () => {
    mocks.useAuth.mockReturnValue({ isAuthenticated: false, user: null });

    const { result } = renderHook(() => useUnreadCount());
    expect(result.current.count).toBe(0);
    expect(mocks.polling.enabled).toBe(false);
    expect(instances).toHaveLength(0);
    expect(mocks.getUnreadCount).not.toHaveBeenCalled();
  });
});
