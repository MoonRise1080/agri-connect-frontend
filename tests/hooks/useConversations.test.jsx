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
});
