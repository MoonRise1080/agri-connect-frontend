import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import useMessages from "@/features/messaging/hooks/useMessages";
import { disconnectEcho } from "@/lib/echo";
import { resetPusher } from "../fakePusher";

const mocks = vi.hoisted(() => ({
  useMessagingKeys: vi.fn(),
  getConversation: vi.fn(),
  getMessages: vi.fn(),
  getMessageChanges: vi.fn(),
  markRead: vi.fn(),
  sendMessage: vi.fn(),
  setConversationState: vi.fn(),
  blockUser: vi.fn(),
  unblockUser: vi.fn(),
  upToDateConversation: vi.fn(),
  polling: { task: null, enabled: false, intervalMs: null },
}));

vi.mock("@/features/messaging/messagingKeysContext", () => ({ useMessagingKeys: mocks.useMessagingKeys }));
vi.mock("@/features/messaging/api", () => ({
  deleteConversation: vi.fn(),
  deleteMessage: vi.fn(),
  editMessage: vi.fn(),
  errorCode: (error) => error?.response?.data?.code ?? null,
  getConversation: mocks.getConversation,
  getMessageChanges: mocks.getMessageChanges,
  getMessages: mocks.getMessages,
  markRead: mocks.markRead,
  sendMessage: mocks.sendMessage,
  setConversationState: mocks.setConversationState,
}));
vi.mock("@/features/moderation/api", () => ({
  blockUser: mocks.blockUser,
  unblockUser: mocks.unblockUser,
}));
vi.mock("@/features/messaging/crypto/cipher", () => ({ encryptContent: vi.fn() }));
vi.mock("@/features/messaging/crypto/store", () => ({
  deleteConversationRecords: vi.fn(async () => {}),
  deleteMessageRecords: vi.fn(async () => {}),
  saveMessageRecords: vi.fn(async () => {}),
}));
vi.mock("@/features/messaging/keyUpkeep", () => ({
  answerKeyChange: vi.fn(async () => null),
  upToDateConversation: mocks.upToDateConversation,
}));
vi.mock("@/features/messaging/messageContent", () => {
  const shape = (message) => ({
    ...message,
    text: message.deleted ? null : `text:${message.ciphertext}`,
    files: [],
    unreadable: false,
  });
  return {
    createKeyRing: vi.fn(() => ({ get: vi.fn(async () => ({})) })),
    openMessage: vi.fn(async (_ring, _conversation, message) => shape(message)),
    openMessages: vi.fn(async (_ring, _conversation, messages) => messages.map(shape)),
    sealMessage: vi.fn(async () => ({
      ciphertext: "local-cipher",
      iv: "local-iv",
      blobs: [],
      content: { text: "hi there", attachments: [] },
    })),
    searchRecord: vi.fn(() => null),
    withContent: vi.fn((message, content) => ({ ...message, text: content.text, files: [], unreadable: false })),
  };
});
vi.mock("@/features/messaging/unreadEvents", () => ({ notifyUnreadChanged: vi.fn() }));
vi.mock("@/features/messaging/hooks/usePolling", () => ({
  default: (task, intervalMs, enabled) => {
    mocks.polling.task = task;
    mocks.polling.intervalMs = intervalMs;
    mocks.polling.enabled = enabled;
  },
}));
vi.mock("pusher-js", () => import("../fakePusher.js"));

function conversation(blockedByMe = false) {
  return {
    id: 7,
    role: "buying",
    other_user: {
      id: 2,
      name: "Karim",
      avatar_url: null,
      district: "Dhaka",
      online: true,
      blocked_by_me: blockedByMe,
    },
    last_message: null,
    last_message_at: "2026-12-20T10:00:00Z",
    unread_count: 0,
    latest_card: null,
    pinned: false,
    muted: false,
    archived: false,
    deleted: false,
    last_read_message_id: 10,
    cleared_up_to_message_id: null,
    other_last_read_message_id: 8,
    key_version: 1,
    keys: [],
  };
}

function message(id, senderId, ciphertext) {
  return {
    id,
    conversation_id: 7,
    sender_id: senderId,
    is_mine: senderId === 1,
    type: "text",
    ciphertext,
    iv: `iv-${id}`,
    key_version: 1,
    body: null,
    event: null,
    event_data: null,
    card: null,
    reply_to_message_id: null,
    attachments: [],
    edited: false,
    edited_at: null,
    deleted: false,
    created_at: new Date(Date.UTC(2026, 11, 20, 10, 0, id % 60)).toISOString(),
  };
}

function initialMessages() {
  return [message(10, 2, "old-10"), message(9, 1, "old-9")];
}

async function renderReady() {
  const view = renderHook(() => useMessages(7));
  await waitFor(() => expect(view.result.current.status).toBe("ready"));
  return view;
}

describe("FE-5.4 blocking from an open chat (useMessages)", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_PUSHER_APP_KEY", "");
    vi.stubEnv("VITE_PUSHER_APP_CLUSTER", "");
    resetPusher();

    Object.values(mocks).forEach((mock) => {
      if (typeof mock === "function") mock.mockReset();
    });
    mocks.useMessagingKeys.mockReturnValue({ identity: { userId: 1, version: 1 } });
    mocks.getConversation.mockResolvedValue(conversation());
    mocks.upToDateConversation.mockImplementation(async (_identity, current) => current);
    mocks.getMessages.mockResolvedValue({
      data: initialMessages(),
      meta: { has_more_before: false, has_more_after: false },
      conversation: conversation(),
    });
    mocks.getMessageChanges.mockResolvedValue({ data: [], server_time: "2026-12-20T10:00:05Z" });
    mocks.markRead.mockResolvedValue({ last_read_message_id: 11, unread_count: 0 });
    mocks.sendMessage.mockResolvedValue(message(12, 1, "local-cipher"));
    mocks.blockUser.mockResolvedValue(true);
    mocks.unblockUser.mockResolvedValue(false);
    mocks.polling.task = null;
    mocks.polling.enabled = false;
    mocks.polling.intervalMs = null;
  });

  afterEach(() => {
    disconnectEcho();
    resetPusher();
    vi.unstubAllEnvs();
  });

  it("block() blocks the other user, then refreshes the conversation so blocked_by_me comes from the server, keeping the history", async () => {
    const { result } = await renderReady();
    expect(result.current.conversation.other_user.blocked_by_me).toBe(false);
    mocks.getConversation.mockClear();

    mocks.blockUser.mockResolvedValueOnce(true);
    mocks.getConversation.mockResolvedValueOnce(conversation(true));

    await act(async () => {
      await result.current.block();
    });

    expect(mocks.blockUser).toHaveBeenCalledWith(2);
    expect(mocks.getConversation).toHaveBeenCalledWith(7);
    expect(result.current.conversation.other_user.blocked_by_me).toBe(true);
    expect(result.current.messages.map((m) => m.id)).toEqual([9, 10]);
    expect(result.current.status).toBe("ready");
  });

  it("unblock() unblocks the other user and refreshes the conversation back to blocked_by_me false", async () => {
    mocks.getMessages.mockResolvedValueOnce({
      data: initialMessages(),
      meta: { has_more_before: false, has_more_after: false },
      conversation: conversation(true),
    });
    const { result } = await renderReady();
    expect(result.current.conversation.other_user.blocked_by_me).toBe(true);
    mocks.getConversation.mockClear();

    mocks.unblockUser.mockResolvedValueOnce(false);
    mocks.getConversation.mockResolvedValueOnce(conversation(false));

    await act(async () => {
      await result.current.unblock();
    });

    expect(mocks.unblockUser).toHaveBeenCalledWith(2);
    expect(mocks.getConversation).toHaveBeenCalledWith(7);
    expect(result.current.conversation.other_user.blocked_by_me).toBe(false);
    expect(result.current.messages.map((m) => m.id)).toEqual([9, 10]);
  });

  it("falls back to the block API's answer when refreshing the conversation fails", async () => {
    const { result } = await renderReady();

    mocks.blockUser.mockResolvedValueOnce(true);
    mocks.getConversation.mockRejectedValueOnce(new Error("offline"));

    await act(async () => {
      await result.current.block();
    });

    expect(mocks.blockUser).toHaveBeenCalledWith(2);
    expect(mocks.getConversation).toHaveBeenCalledWith(7);
    expect(result.current.conversation.other_user.blocked_by_me).toBe(true);
    expect(result.current.messages.map((m) => m.id)).toEqual([9, 10]);
  });

  it("leaves the conversation untouched and rejects when the block API refuses", async () => {
    const { result } = await renderReady();
    const failure = { response: { status: 404, data: { code: "USER_NOT_FOUND", error: "User not found." } } };
    mocks.blockUser.mockRejectedValueOnce(failure);
    mocks.getConversation.mockClear();

    await act(async () => {
      await expect(result.current.block()).rejects.toBe(failure);
    });

    expect(mocks.getConversation).not.toHaveBeenCalled();
    expect(result.current.conversation.other_user.blocked_by_me).toBe(false);
  });

  it("records USER_UNAVAILABLE on an unsent message when the other person has blocked me", async () => {
    const refusal = {
      isAxiosError: true,
      response: {
        status: 403,
        data: {
          success: false,
          error: "You can't message this user right now.",
          message: "You can't message this user right now.",
          code: "USER_UNAVAILABLE",
        },
      },
    };
    mocks.sendMessage.mockRejectedValueOnce(refusal);
    const { result } = await renderReady();

    let localId;
    act(() => {
      localId = result.current.send({ text: "Hello" });
    });

    await waitFor(() => {
      const sent = result.current.messages.find((m) => m.localId === localId);
      expect(sent?.status).toBe("failed");
    });
    const failed = result.current.messages.find((m) => m.localId === localId);
    expect(failed.failure).toBe("USER_UNAVAILABLE");
  });
});
