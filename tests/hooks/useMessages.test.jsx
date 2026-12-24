import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import useMessages from "@/features/messaging/hooks/useMessages";
import { disconnectEcho } from "@/lib/echo";
import { setToken } from "@/lib/session";
import { instances, resetPusher } from "../fakePusher";

const mocks = vi.hoisted(() => ({
  useMessagingKeys: vi.fn(),
  getConversation: vi.fn(),
  getMessages: vi.fn(),
  getMessageChanges: vi.fn(),
  markRead: vi.fn(),
  sendMessage: vi.fn(),
  setConversationState: vi.fn(),
  editMessage: vi.fn(),
  deleteMessage: vi.fn(),
  deleteConversation: vi.fn(),
  upToDateConversation: vi.fn(),
  polling: { task: null, enabled: false, intervalMs: null },
}));

vi.mock("@/features/messaging/messagingKeysContext", () => ({ useMessagingKeys: mocks.useMessagingKeys }));
vi.mock("@/features/messaging/api", () => ({
  deleteConversation: mocks.deleteConversation,
  deleteMessage: mocks.deleteMessage,
  editMessage: mocks.editMessage,
  errorCode: () => null,
  getConversation: mocks.getConversation,
  getMessageChanges: mocks.getMessageChanges,
  getMessages: mocks.getMessages,
  markRead: mocks.markRead,
  sendMessage: mocks.sendMessage,
  setConversationState: mocks.setConversationState,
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

function conversation(overrides = {}) {
  return {
    id: 7,
    role: "buying",
    other_user: { id: 2, name: "Karim", avatar_url: null, district: "Dhaka", online: true },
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
    ...overrides,
  };
}

function message(id, senderId, ciphertext, overrides = {}) {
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
    ...overrides,
  };
}

function initialMessages() {
  return [message(10, 2, "old-10"), message(9, 1, "old-9")];
}

/** Let pending promise chains (openMessage, afterArrival, markRead) settle. */
async function flush() {
  await act(async () => {
    for (let i = 0; i < 8; i += 1) await Promise.resolve();
  });
}

async function renderReady() {
  const view = renderHook(() => useMessages(7));
  await waitFor(() => expect(view.result.current.status).toBe("ready"));
  return view;
}

describe("FE-4.3 useMessages live events and fallback polling", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_PUSHER_APP_KEY", "test-key");
    vi.stubEnv("VITE_PUSHER_APP_CLUSTER", "ap2");
    setToken("jwt-token-1");
    resetPusher();

    mocks.useMessagingKeys.mockReset();
    mocks.getConversation.mockReset();
    mocks.getMessages.mockReset();
    mocks.getMessageChanges.mockReset();
    mocks.markRead.mockReset();
    mocks.sendMessage.mockReset();
    mocks.upToDateConversation.mockReset();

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
    mocks.sendMessage.mockResolvedValue(message(12, 1, "local-cipher", { iv: "local-iv" }));
    mocks.polling.task = null;
    mocks.polling.enabled = false;
    mocks.polling.intervalMs = null;
  });

  afterEach(() => {
    disconnectEcho();
    resetPusher();
    vi.unstubAllEnvs();
  });

  it("opens the chat with one request: takes the conversation from the messages response (FE-6.1)", async () => {
    const { result } = await renderReady();
    expect(mocks.getMessages).toHaveBeenCalledTimes(1);
    expect(mocks.getMessages).toHaveBeenCalledWith(7, { limit: 30 });
    expect(mocks.getConversation).not.toHaveBeenCalled(); // no separate GET /conversations/7
    expect(mocks.upToDateConversation).toHaveBeenCalledWith({ userId: 1, version: 1 }, conversation());
    expect(result.current.status).toBe("ready");
    expect(result.current.conversation).toEqual(conversation());
    expect(result.current.messages.map((m) => m.id)).toEqual([9, 10]);
  });

  it("also opens a jump to an old message with one request (around) (FE-6.1)", async () => {
    const view = renderHook(() => useMessages(7, { around: 5 }));
    await waitFor(() => expect(view.result.current.status).toBe("ready"));
    expect(mocks.getMessages).toHaveBeenCalledTimes(1);
    expect(mocks.getMessages).toHaveBeenCalledWith(7, { around: 5, limit: 30 });
    expect(mocks.getConversation).not.toHaveBeenCalled();
    expect(view.result.current.conversation.id).toBe(7);
    expect(view.result.current.messages.map((m) => m.id)).toEqual([9, 10]);
  });

  it("renews an outdated chat key after the messages response and uses the renewed conversation (FE-6.1)", async () => {
    const renewed = conversation({ key_version: 2, keys: [{ version: 2, wrapped_key: "new", user_key_version: 2 }] });
    let folded;
    mocks.upToDateConversation.mockImplementation(async (_identity, current) => {
      folded = current;
      return renewed;
    });

    const { result } = await renderReady();
    expect(folded).toEqual(conversation()); // the folded conversation arrived with the messages page
    expect(mocks.upToDateConversation).toHaveBeenCalledTimes(1);
    expect(mocks.getConversation).not.toHaveBeenCalled();
    expect(result.current.status).toBe("ready");
    expect(result.current.conversation.key_version).toBe(2);
    expect(result.current.conversation.keys).toEqual(renewed.keys);
  });

  it("keeps the not-found status when the single messages request answers 404 (FE-6.1)", async () => {
    mocks.getMessages.mockRejectedValue({ response: { status: 404 } });
    const view = renderHook(() => useMessages(7));
    await waitFor(() => expect(view.result.current.status).toBe("not-found"));
    expect(mocks.getConversation).not.toHaveBeenCalled();
  });

  it("polls the thread every 4 s as the fallback when Pusher is not connected", async () => {
    const { result } = await renderReady();
    expect(result.current.messages.map((m) => m.id)).toEqual([9, 10]);
    expect(result.current.messages[1].text).toBe("text:old-10");
    expect(mocks.polling.intervalMs).toBe(4000);
    expect(mocks.polling.enabled).toBe(true);

    await act(async () => {
      await mocks.polling.task();
    });
    expect(mocks.getMessageChanges).toHaveBeenCalled();
    expect(mocks.getMessages).toHaveBeenLastCalledWith(7, { after: 10, limit: 100 });
  });

  it("adds a live MessageSent from the other user, opens it, remembers it and marks it read", async () => {
    const { result } = await renderReady();
    const pusher = instances[0];
    expect(pusher.subscription("private-conversation.7")).not.toBeNull();

    act(() => pusher.setState("connected"));
    await flush(); // catch-up after connecting

    act(() =>
      pusher.emit("private-conversation.7", "MessageSent", {
        message: message(11, 2, "new-11", { is_mine: undefined }),
      }),
    );
    await waitFor(() => expect(result.current.messages.some((m) => m.id === 11)).toBe(true));

    const live = result.current.messages.find((m) => m.id === 11);
    expect(live.is_mine).toBe(false);
    expect(live.text).toBe("text:new-11");
    await waitFor(() => expect(mocks.markRead).toHaveBeenCalledWith(7, 11));
    await waitFor(() => expect(result.current.conversation.last_read_message_id).toBe(11));
  });

  it("accepts a live MessageSent from this account's other tab as mine", async () => {
    const { result } = await renderReady();
    const pusher = instances[0];
    act(() => pusher.setState("connected"));
    await flush();

    act(() =>
      pusher.emit("private-conversation.7", "MessageSent", {
        message: message(12, 1, "other-tab", { is_mine: undefined }),
      }),
    );
    await waitFor(() => expect(result.current.messages.some((m) => m.id === 12)).toBe(true));

    expect(result.current.messages.find((m) => m.id === 12).is_mine).toBe(true);
    expect(result.current.conversation.last_read_message_id).toBe(12);
  });

  it("skips the echo of this tab's own message while it is still sending, then reconciles from the response", async () => {
    let resolveSend;
    mocks.sendMessage.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSend = resolve;
        }),
    );
    const { result } = await renderReady();
    const pusher = instances[0];
    act(() => pusher.setState("connected"));
    await flush();

    let localId;
    act(() => {
      localId = result.current.send({ text: "hi there" });
    });
    await waitFor(() => expect(mocks.sendMessage).toHaveBeenCalled());
    expect(result.current.messages.some((m) => m.localId === localId && m.status === "sending")).toBe(true);

    // The server broadcasts before the POST response reaches the browser: no duplicate bubble.
    act(() =>
      pusher.emit("private-conversation.7", "MessageSent", {
        message: message(13, 1, "local-cipher", { iv: "local-iv", is_mine: undefined }),
      }),
    );
    await flush();
    expect(result.current.messages.filter((m) => m.id === 13)).toHaveLength(0);
    expect(result.current.messages.filter((m) => m.localId === localId)).toHaveLength(1);

    // The POST answer replaces the optimistic copy with the stored message.
    await act(async () => {
      resolveSend(message(13, 1, "local-cipher", { iv: "local-iv" }));
      await Promise.resolve();
    });
    await waitFor(() => expect(result.current.messages.some((m) => m.id === 13)).toBe(true));
    expect(result.current.messages.filter((m) => m.localId === localId)).toHaveLength(0);
    expect(result.current.messages.filter((m) => m.id === 13)).toHaveLength(1);
    expect(result.current.messages.find((m) => m.id === 13).status).toBe("sent");
  });

  it("applies MessageDeleted for a loaded message and ignores deletions of messages not loaded", async () => {
    const { result } = await renderReady();
    const pusher = instances[0];
    act(() => pusher.setState("connected"));
    await flush();

    act(() =>
      pusher.emit("private-conversation.7", "MessageDeleted", {
        message: message(10, 2, null, {
          deleted: true,
          iv: null,
          key_version: null,
          is_mine: undefined,
        }),
      }),
    );
    await waitFor(() => {
      const deleted = result.current.messages.find((m) => m.id === 10);
      expect(deleted.deleted).toBe(true);
      expect(deleted.text).toBeNull();
      expect(deleted.files).toEqual([]);
    });

    act(() =>
      pusher.emit("private-conversation.7", "MessageDeleted", {
        message: message(999, 2, null, { deleted: true, iv: null, key_version: null, is_mine: undefined }),
      }),
    );
    await flush();
    expect(result.current.messages.some((m) => m.id === 999)).toBe(false);
  });

  it("applies MessagesRead instantly for read ticks and for my own read point, never moving backwards", async () => {
    const { result } = await renderReady();
    const pusher = instances[0];
    act(() => pusher.setState("connected"));
    await flush();

    act(() =>
      pusher.emit("private-conversation.7", "MessagesRead", {
        conversation_id: 7,
        user_id: 2,
        last_read_message_id: 10,
      }),
    );
    expect(result.current.conversation.other_last_read_message_id).toBe(10);

    act(() =>
      pusher.emit("private-conversation.7", "MessagesRead", {
        conversation_id: 7,
        user_id: 2,
        last_read_message_id: 4,
      }),
    );
    expect(result.current.conversation.other_last_read_message_id).toBe(10);

    act(() =>
      pusher.emit("private-conversation.7", "MessagesRead", {
        conversation_id: 7,
        user_id: 1,
        last_read_message_id: 11,
      }),
    );
    expect(result.current.conversation.last_read_message_id).toBe(11);
  });

  it("while connected polls only the conversation every 60 s, refreshes edits on message_edited, and resumes full 4 s polling on disconnect (FQ9-c)", async () => {
    const { result } = await renderReady();
    const pusher = instances[0];
    expect(mocks.polling.intervalMs).toBe(4000);

    // Not connected: the normal tick fetches new messages with `after` and changes.
    await act(async () => {
      await mocks.polling.task();
    });
    expect(mocks.getMessages).toHaveBeenLastCalledWith(7, { after: 10, limit: 100 });
    expect(mocks.getMessageChanges).toHaveBeenCalled();

    // Connecting catches up once (after + changes + conversation) and slows the conversation poll
    // to once a minute.
    mocks.getMessages.mockClear();
    mocks.getMessageChanges.mockClear();
    mocks.getConversation.mockClear();
    act(() => pusher.setState("connected"));
    await flush();
    expect(mocks.polling.intervalMs).toBe(60000);
    expect(mocks.getMessages).toHaveBeenCalledWith(7, { after: 10, limit: 100 });
    expect(mocks.getMessageChanges).toHaveBeenCalled();
    expect(mocks.getConversation).toHaveBeenCalled();

    // While connected a tick refreshes only the conversation: no `changes` and no `after`.
    mocks.getMessages.mockClear();
    mocks.getMessageChanges.mockClear();
    mocks.getConversation.mockClear();
    await act(async () => {
      await mocks.polling.task();
    });
    expect(mocks.getConversation).toHaveBeenCalledTimes(1);
    expect(mocks.getMessages).not.toHaveBeenCalled();
    expect(mocks.getMessageChanges).not.toHaveBeenCalled();

    // A ConversationUpdated `message_edited` for this chat runs one `changes` request; another
    // chat's event is ignored.
    mocks.getMessageChanges.mockResolvedValueOnce({
      data: [message(10, 2, "edited-10", { edited: true, edited_at: "2026-12-20T10:02:00Z" })],
      server_time: "2026-12-20T10:02:05Z",
    });
    act(() => {
      pusher.emit("private-user.1", "ConversationUpdated", {
        conversation_id: 99,
        reason: "message_edited",
        unread_count: 0,
      });
    });
    await flush();
    expect(mocks.getMessageChanges).not.toHaveBeenCalled();
    act(() => {
      pusher.emit("private-user.1", "ConversationUpdated", {
        conversation_id: 7,
        reason: "message_edited",
        unread_count: 0,
      });
    });
    await waitFor(() => expect(mocks.getMessageChanges).toHaveBeenCalledTimes(1));
    expect(mocks.getMessageChanges).toHaveBeenCalledWith(7, expect.any(String));
    await waitFor(() => {
      const edited = result.current.messages.find((m) => m.id === 10);
      expect(edited.edited).toBe(true);
      expect(edited.text).toBe("text:edited-10");
    });

    // Pusher unreachable: the full 4 s polling (after + changes) resumes automatically.
    act(() => pusher.setState("unavailable"));
    await flush();
    expect(mocks.polling.intervalMs).toBe(4000);
    mocks.getMessages.mockClear();
    mocks.getMessageChanges.mockClear();
    await act(async () => {
      await mocks.polling.task();
    });
    expect(mocks.getMessages).toHaveBeenCalledWith(7, { after: 10, limit: 100 });
    expect(mocks.getMessageChanges).toHaveBeenCalled();
  });

  it("does not poll `after` or receive events when Pusher is not configured (polling fallback only)", async () => {
    vi.stubEnv("VITE_PUSHER_APP_KEY", "");
    vi.stubEnv("VITE_PUSHER_APP_CLUSTER", "");
    await renderReady();
    expect(instances).toHaveLength(0);
    expect(mocks.polling.enabled).toBe(true);

    await act(async () => {
      await mocks.polling.task();
    });
    expect(mocks.getMessages).toHaveBeenLastCalledWith(7, { after: 10, limit: 100 });
  });

  it("loads older messages 10 at a time with `before` and keeps them oldest first", async () => {
    const calls = [];
    mocks.getMessages.mockImplementation(async (_id, options = {}) => {
      calls.push(options);
      if (options.before) {
        return {
          data: [message(options.before - 1, 2, "older"), message(options.before - 2, 2, "older")],
          meta: { has_more_before: true, has_more_after: false },
          conversation: conversation(),
        };
      }
      return { data: initialMessages(), meta: { has_more_before: true, has_more_after: false }, conversation: conversation() };
    });

    const { result } = await renderReady();
    expect(calls[0]).toEqual({ limit: 30 }); // the first page stays 30 messages
    expect(result.current.messages.map((m) => m.id)).toEqual([9, 10]);
    expect(result.current.hasMoreBefore).toBe(true);

    await act(async () => {
      await result.current.loadOlder();
    });
    expect(calls).toContainEqual({ before: 9, limit: 10 }); // scroll up: 10 older messages
    expect(result.current.messages.map((m) => m.id)).toEqual([7, 8, 9, 10]);
    expect(result.current.hasMoreBefore).toBe(true);
    expect(result.current.loadingOlder).toBe(false);
  });
});
