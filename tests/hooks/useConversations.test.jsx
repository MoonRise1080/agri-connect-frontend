import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import useConversations from "@/features/messaging/hooks/useConversations";
import { disconnectEcho } from "@/lib/echo";
import { setToken } from "@/lib/session";
import { instances, resetPusher } from "../fakePusher";

const mocks = vi.hoisted(() => ({
  useMessagingKeys: vi.fn(),
  getConversations: vi.fn(),
  setConversationState: vi.fn(),
  deleteConversation: vi.fn(),
  polling: { task: null, enabled: false, intervalMs: null },
}));

vi.mock("@/features/messaging/messagingKeysContext", () => ({ useMessagingKeys: mocks.useMessagingKeys }));
vi.mock("@/features/messaging/api", () => ({
  deleteConversation: mocks.deleteConversation,
  getConversations: mocks.getConversations,
  setConversationState: mocks.setConversationState,
}));
vi.mock("@/features/messaging/keyUpkeep", () => ({
  upToDateConversation: vi.fn(async (_identity, conversation) => conversation),
}));
vi.mock("@/features/messaging/messageContent", () => ({
  createKeyRing: vi.fn(() => ({})),
  openMessage: vi.fn(async (_ring, _conversation, message) => ({
    ...message,
    text: "preview",
    files: [],
    unreadable: false,
  })),
}));
vi.mock("@/features/messaging/crypto/store", () => ({
  deleteConversationRecords: vi.fn(async () => {}),
}));
vi.mock("@/features/messaging/hooks/usePolling", () => ({
  default: (task, intervalMs, enabled) => {
    mocks.polling.task = task;
    mocks.polling.intervalMs = intervalMs;
    mocks.polling.enabled = enabled;
  },
}));
vi.mock("pusher-js", () => import("../fakePusher.js"));

function conversation(overrides = {}) {
  return {
    id: 5,
    role: "buying",
    other_user: { id: 2, name: "Karim", avatar_url: null, district: "Dhaka", online: true },
    last_message: {
      id: 10,
      conversation_id: 5,
      sender_id: 2,
      is_mine: false,
      type: "text",
      ciphertext: "old",
      iv: "iv",
      key_version: 1,
      attachments: [],
      deleted: false,
    },
    last_message_at: "2026-12-20T10:00:00Z",
    unread_count: 1,
    latest_card: null,
    pinned: false,
    muted: false,
    archived: false,
    deleted: false,
    last_read_message_id: 9,
    cleared_up_to_message_id: null,
    other_last_read_message_id: null,
    key_version: 1,
    keys: [],
    ...overrides,
  };
}

describe("FE-4.4 useConversations", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_PUSHER_APP_KEY", "test-key");
    vi.stubEnv("VITE_PUSHER_APP_CLUSTER", "ap2");
    setToken("jwt-token-1");
    resetPusher();
    mocks.useMessagingKeys.mockReset();
    mocks.getConversations.mockReset();
    mocks.useMessagingKeys.mockReturnValue({ identity: { userId: 1, version: 1, publicKey: "pk", privateKey: "sk" } });
    mocks.getConversations.mockResolvedValue({
      data: [conversation()],
      pagination: { current_page: 1, last_page: 1 },
    });
    mocks.polling.task = null;
    mocks.polling.enabled = false;
    mocks.polling.intervalMs = null;
  });

  afterEach(() => {
    disconnectEcho();
    resetPusher();
    vi.unstubAllEnvs();
  });

  it("polls every 30 s as the fallback, refreshes on ConversationUpdated while connected, and stops polling", async () => {
    const { result } = renderHook(() => useConversations({ search: "", filter: "all" }));
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.conversations).toHaveLength(1);
    expect(result.current.conversations[0].unread_count).toBe(1);
    expect(mocks.polling.intervalMs).toBe(30000);
    expect(mocks.polling.enabled).toBe(true);

    // Fallback poll while Pusher isn't connected.
    await act(async () => {
      await mocks.polling.task();
    });
    expect(mocks.getConversations).toHaveBeenCalledTimes(2);

    const pusher = instances[0];
    expect(pusher.subscription("private-user.1")).not.toBeNull();

    act(() => pusher.setState("connected"));
    expect(mocks.polling.enabled).toBe(false);
    await waitFor(() => expect(mocks.getConversations).toHaveBeenCalledTimes(3)); // catch up once on connect

    const updated = conversation({
      unread_count: 2,
      last_message: { ...conversation().last_message, id: 11, ciphertext: "new" },
    });
    mocks.getConversations.mockResolvedValue({
      data: [updated],
      pagination: { current_page: 1, last_page: 1 },
    });

    act(() =>
      pusher.emit("private-user.1", "ConversationUpdated", {
        conversation_id: 5,
        reason: "message_sent",
        unread_count: 2,
      }),
    );
    await waitFor(() => expect(result.current.conversations[0].unread_count).toBe(2));
    expect(result.current.conversations[0].last_message.id).toBe(11);
    expect(mocks.getConversations).toHaveBeenCalledTimes(4);

    // Connection lost: fallback polling is enabled again.
    act(() => pusher.setState("unavailable"));
    expect(mocks.polling.enabled).toBe(true);
  });

  it("keeps polling when Pusher is not configured", async () => {
    vi.stubEnv("VITE_PUSHER_APP_KEY", "");
    vi.stubEnv("VITE_PUSHER_APP_CLUSTER", "");

    const { result } = renderHook(() => useConversations({ search: "", filter: "all" }));
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(instances).toHaveLength(0);
    expect(mocks.polling.enabled).toBe(true);
  });

  it("debounces a burst of refresh calls into one quiet inbox reload after 400 ms (FQ9-b, FE-6.2.2)", async () => {
    const { result } = renderHook(() => useConversations({ search: "", filter: "all" }));
    await waitFor(() => expect(result.current.status).toBe("ready"));
    mocks.getConversations.mockClear();

    let burst;
    act(() => {
      burst = Promise.all([result.current.refresh(), result.current.refresh(), result.current.refresh()]);
    });
    expect(mocks.getConversations).not.toHaveBeenCalled(); // nothing goes out at once

    await act(async () => {
      await burst;
    });
    expect(mocks.getConversations).toHaveBeenCalledTimes(1);
    expect(mocks.getConversations).toHaveBeenCalledWith({ search: "", filter: "all", page: 1, perPage: 20 });
  });

  it("coalesces a burst of ConversationUpdated events into one quiet reload while live (FQ9-b)", async () => {
    const { result } = renderHook(() => useConversations({ search: "", filter: "all" }));
    await waitFor(() => expect(result.current.status).toBe("ready"));
    const pusher = instances[0];
    act(() => pusher.setState("connected"));
    await waitFor(() => expect(mocks.getConversations).toHaveBeenCalledTimes(2)); // catch-up on connect
    mocks.getConversations.mockClear();

    const updated = conversation({
      unread_count: 3,
      last_message: { ...conversation().last_message, id: 12, ciphertext: "newest" },
    });
    mocks.getConversations.mockResolvedValue({
      data: [updated],
      pagination: { current_page: 1, last_page: 1 },
    });
    act(() => {
      for (const reason of ["message_sent", "messages_read", "message_edited"]) {
        pusher.emit("private-user.1", "ConversationUpdated", {
          conversation_id: 5,
          reason,
          unread_count: 3,
        });
      }
    });
    await waitFor(() => expect(result.current.conversations[0].unread_count).toBe(3), { timeout: 2000 });
    expect(mocks.getConversations).toHaveBeenCalledTimes(1);
    expect(result.current.conversations[0].last_message.id).toBe(12);
  });
});

/** The API's page / per_page paging over a fixed list of chats. */
function paged(all) {
  return async ({ page = 1, perPage = 20 } = {}) => ({
    data: all.slice((page - 1) * perPage, page * perPage),
    pagination: { current_page: page, last_page: Math.max(1, Math.ceil(all.length / perPage)) },
  });
}

describe("FE-6.4 useConversations scroll paging (decision SP7)", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_PUSHER_APP_KEY", "");
    vi.stubEnv("VITE_PUSHER_APP_CLUSTER", "");
    setToken("jwt-token-1");
    resetPusher();
    mocks.useMessagingKeys.mockReset();
    mocks.getConversations.mockReset();
    mocks.useMessagingKeys.mockReturnValue({ identity: { userId: 1, version: 1, publicKey: "pk", privateKey: "sk" } });
    mocks.polling.task = null;
    mocks.polling.enabled = false;
    mocks.polling.intervalMs = null;
  });

  afterEach(() => {
    disconnectEcho();
    resetPusher();
    vi.unstubAllEnvs();
  });

  it("loads 20 chats first, then appends 10 at a time when loadMore runs", async () => {
    const all = Array.from({ length: 35 }, (_, index) => conversation({ id: index + 1 }));
    mocks.getConversations.mockImplementation(paged(all));

    const { result } = renderHook(() => useConversations({ search: "", filter: "all" }));
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(mocks.getConversations).toHaveBeenNthCalledWith(1, { search: "", filter: "all", page: 1, perPage: 20 });
    expect(result.current.conversations.map((c) => c.id)).toEqual(all.slice(0, 20).map((c) => c.id));
    expect(result.current.hasMore).toBe(true);

    // Scroll down: page 3 with per_page 10 is offset 20 — the chats after the first 20.
    await act(async () => {
      await result.current.loadMore();
    });
    expect(mocks.getConversations).toHaveBeenNthCalledWith(2, { search: "", filter: "all", page: 3, perPage: 10 });
    expect(result.current.conversations.map((c) => c.id)).toEqual(all.slice(0, 30).map((c) => c.id));
    expect(result.current.hasMore).toBe(true);

    await act(async () => {
      await result.current.loadMore();
    });
    expect(mocks.getConversations).toHaveBeenNthCalledWith(3, { search: "", filter: "all", page: 4, perPage: 10 });
    expect(result.current.conversations.map((c) => c.id)).toEqual(all.map((c) => c.id)); // 35, no duplicates
    expect(result.current.hasMore).toBe(false);
    expect(result.current.loadingMore).toBe(false);

    // No more chats: loadMore is a no-op.
    await act(async () => {
      await result.current.loadMore();
    });
    expect(mocks.getConversations).toHaveBeenCalledTimes(3);
  });

  it("keeps as many chats as are shown on refresh, reading more than 50 as 50 + steps of 10", async () => {
    const all = Array.from({ length: 65 }, (_, index) => conversation({ id: index + 1 }));
    mocks.getConversations.mockImplementation(paged(all));

    const { result } = renderHook(() => useConversations({ search: "", filter: "all" }));
    await waitFor(() => expect(result.current.status).toBe("ready"));
    for (let i = 0; i < 4; i += 1) {
      await act(async () => {
        await result.current.loadMore();
      });
    }
    expect(result.current.conversations).toHaveLength(60); // 20 + 4 × 10
    expect(result.current.hasMore).toBe(true);

    mocks.getConversations.mockClear();
    await act(async () => {
      await result.current.refresh();
    });
    expect(mocks.getConversations).toHaveBeenNthCalledWith(1, { search: "", filter: "all", page: 1, perPage: 50 });
    expect(mocks.getConversations).toHaveBeenNthCalledWith(2, { search: "", filter: "all", page: 6, perPage: 10 });
    expect(mocks.getConversations).toHaveBeenCalledTimes(2);
    expect(result.current.conversations).toHaveLength(60);
    expect(result.current.hasMore).toBe(true);
  });

  it("drops a loadMore answer that arrives after a refresh has started", async () => {
    const all = Array.from({ length: 35 }, (_, index) => conversation({ id: index + 1 }));
    let releaseMore;
    const base = paged(all);
    mocks.getConversations.mockImplementation((params) => {
      if (params.page === 3 && params.perPage === 10) {
        return new Promise((resolve) => {
          releaseMore = () => resolve(base(params));
        });
      }
      return base(params);
    });

    const { result } = renderHook(() => useConversations({ search: "", filter: "all" }));
    await waitFor(() => expect(result.current.status).toBe("ready"));

    let more;
    act(() => {
      more = result.current.loadMore();
    });
    await act(async () => {
      await result.current.refresh();
    });
    expect(result.current.conversations).toHaveLength(20);

    await act(async () => {
      releaseMore();
      await more;
    });
    expect(result.current.conversations).toHaveLength(20); // the stale append was ignored
  });
});
