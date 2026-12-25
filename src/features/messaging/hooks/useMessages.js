import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MAX_ATTACHMENTS, MAX_TEXT_LENGTH, MESSAGES_MORE_SIZE, MESSAGES_PAGE_SIZE } from "@/constants/messaging";
import {
  deleteConversation,
  deleteMessage,
  editMessage,
  errorCode,
  getConversation,
  getMessageChanges,
  getMessages,
  markRead,
  sendMessage,
  setConversationState,
} from "../api";
import { blockUser, unblockUser } from "@/features/moderation/api";
import { encryptContent } from "../crypto/cipher";
import { deleteConversationRecords, deleteMessageRecords, saveMessageRecords } from "../crypto/store";
import { answerKeyChange, upToDateConversation } from "../keyUpkeep";
import { createKeyRing, openMessage, openMessages, sealMessage, searchRecord, withContent } from "../messageContent";
import { useMessagingKeys } from "../messagingKeysContext";
import { notifyUnreadChanged } from "../unreadEvents";
import { useEchoChannel, useEchoConnected } from "./useEcho";
import usePolling from "./usePolling";

const POLL_MS = 4_000; // the open chat fallback: every 3–5 s (plan §3.3)
const LIVE_CONVERSATION_POLL_MS = 60_000; // Pusher connected: only the conversation, once a minute (FQ9-c)
const CONVERSATION_EVERY = 3; // read ticks, online, key version: every 3rd fallback poll (~12 s)
const AFTER_LIMIT = 100; // backend messaging.max_page_size

const EMPTY = {
  status: "idle", // idle | loading | ready | error | not-found | deleted
  error: null,
  conversation: null,
  messages: [], // oldest first; messages being sent (no id yet) at the end
  hasMoreBefore: false,
  hasMoreAfter: false, // true after a jump to an old message, until the newest are loaded again
};

/** A sending error with a `code`, like the API's refusals. */
function refusal(code, message = code) {
  return Object.assign(new Error(message), { code });
}

let localCounter = 0;

/**
 * One open chat (FE-3.3.3; plan §3.2, §3.3). Needs the chat keys (status "ready").
 *
 * Loads the newest page of 30 messages, or the page around `options.around` (jump from search),
 * together with the thread's conversation from the same response (FE-6.1, backend SP1) — one
 * request to open a chat; an outdated copy of my chat key is renewed after it arrives. Scrolling
 * up loads 10 more older messages at a time (`MESSAGES_MORE_SIZE`, decision SP7). Fallback polling
 * every 4 s while the tab is visible: new messages (`after`), edits and deletions (`changes`), and
 * every third time the conversation (read ticks, online, key version). While Pusher is connected
 * (FQ9-c option B) it polls no `after`/`changes`, only the conversation once a minute for online /
 * key lines; a `ConversationUpdated` `message_edited` event runs one `changes` request, and full
 * 4 s polling returns when the connection drops (reconnect catches up once). Marks the chat read
 * while it is visible and showing the newest messages. Keeps the chat key renewed after key
 * resets (keyUpkeep.js) and stores decrypted messages for search.
 *
 * Messages are opened (messageContent.js: `text`, `files`, `unreadable`). Messages sent from here
 * also have `localId`, `status` ("sending" | "sent" | "failed"), `progress` (upload, 0–1) and
 * `failure` (the error code when failed).
 *
 * → { ...state (see EMPTY), loadingOlder, loadingNewer,
 *     loadOlder(), loadNewer(), jumpTo(messageId) → Promise<boolean>,
 *     send({ text, files, replyTo, listing }), retry(localId), discard(localId),
 *     edit(messageId, text), remove(messageId, "me" | "everyone"),
 *     setState({ pinned?, muted?, archived? }), block(), unblock(), deleteChat(), reload() }
 * send(): `files` are File objects (or { file, width, height }), `replyTo` a message id, `listing`
 * { type: "produce" | "equipment", id } for a listing card; it returns the message's localId.
 * send() checks the text (≤ 5,000 characters) and file count first and throws { code: "TOO_LONG" |
 * "TOO_MANY_FILES" | "EMPTY" }; network or API failures don't throw, they mark the message failed.
 */
export default function useMessages(conversationId, options = {}) {
  const { identity } = useMessagingKeys();
  const ring = useMemo(() => (identity ? createKeyRing(identity) : null), [identity]);
  const [view, setView] = useState(EMPTY);
  // Real-time (FE-4.3): with Pusher connected, live events deliver new messages, deletions and
  // read receipts; the conversation still refreshes once a minute for online / key lines, edits
  // arrive via the one-shot `changes` on `message_edited` (FE-6.2.3), and full 4 s polling is the
  // fallback whenever the connection is down or not configured.
  const live = useEchoConnected(Boolean(identity) && Boolean(conversationId));
  const liveRef = useRef(live);
  useEffect(() => {
    liveRef.current = live;
  }, [live]);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [loadingNewer, setLoadingNewer] = useState(false);
  const viewRef = useRef(EMPTY);
  const session = useRef(0); // ignores answers that belong to a previous chat
  const poll = useRef({ since: null, count: 0 });
  const inputs = useRef(new Map()); // localId → what send() was given (for retry)
  const inflight = useRef(new Map()); // localId → "ciphertext:iv" while sendMessage waits for its answer
  const around = options.around ?? null;

  const update = useCallback((change) => {
    const next = { ...viewRef.current, ...(typeof change === "function" ? change(viewRef.current) : change) };
    viewRef.current = next;
    setView(next);
  }, []);

  /** Runs `work` only while the same chat is open. */
  const current = useCallback((mine, work) => {
    if (mine === session.current) work();
  }, []);

  const remember = useCallback(
    (messages) => {
      if (!identity) return;
      const records = messages.map(searchRecord).filter(Boolean);
      const gone = messages.filter((m) => m.id && m.deleted).map((m) => m.id);
      saveMessageRecords(identity.userId, records).catch(() => {});
      deleteMessageRecords(identity.userId, gone).catch(() => {});
    },
    [identity],
  );

  const open = useCallback((conversation, messages) => openMessages(ring, conversation, messages), [ring]);

  /** The conversation with an up-to-date key (renewed after a reset of mine). */
  const fetchConversation = useCallback(
    async (id) => upToDateConversation(identity, await getConversation(id)),
    [identity],
  );

  // ---- loading and reading -----------------------------------------------------------------

  /** Marks everything shown as read, when the tab is visible and the newest messages are shown. */
  const readNow = useCallback(
    async (mine = session.current) => {
      const { status, conversation, messages, hasMoreAfter } = viewRef.current;
      if (status !== "ready" || hasMoreAfter || document.visibilityState !== "visible") return;
      const newest = newestId(messages);
      if (!newest || newest <= (conversation.last_read_message_id ?? 0)) return;
      try {
        const result = await markRead(conversation.id, newest);
        current(mine, () =>
          update((v) => ({ conversation: { ...v.conversation, ...result } })),
        );
        if (!liveRef.current) notifyUnreadChanged();
      } catch {
        // tried again after the next poll
      }
    },
    [current, update],
  );

  useEffect(() => {
    const onVisible = () => document.visibilityState === "visible" && readNow();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [readNow]);

  /** After messages arrive: answer a key change of the other person, mark read. */
  const afterArrival = useCallback(
    async (mine, conversation, messages) => {
      const renewed = await answerKeyChange(identity, conversation, messages).catch(() => null);
      if (renewed) current(mine, () => update({ conversation: renewed }));
      await readNow(mine);
    },
    [identity, current, update, readNow],
  );

  const load = useCallback(async () => {
    const mine = ++session.current;
    inputs.current = new Map();
    poll.current = { since: null, count: 0 };
    if (!identity || !conversationId) {
      update(EMPTY);
      return;
    }
    update({ ...EMPTY, status: "loading" });
    try {
      // FE-6.1 (backend SP1): the messages response carries the thread's conversation, so opening a
      // chat is one request. My copy of the chat key is still renewed first when it's from before a
      // reset of mine (upToDateConversation reloads the conversation itself when it renews).
      const page = await getMessages(conversationId, around ? { around, limit: MESSAGES_PAGE_SIZE } : { limit: MESSAGES_PAGE_SIZE });
      const conversation = await upToDateConversation(identity, page.conversation);
      const messages = (await open(conversation, page.data)).reverse();
      current(mine, () => {
        poll.current.since = startOfChanges(messages, conversation);
        update({
          status: "ready",
          conversation,
          messages,
          hasMoreBefore: page.meta.has_more_before,
          hasMoreAfter: page.meta.has_more_after,
        });
        remember(messages);
      });
      if (mine === session.current) await afterArrival(mine, conversation, messages);
    } catch (error) {
      const status = error?.response?.status;
      current(mine, () => update({ ...EMPTY, status: status === 404 || status === 403 ? "not-found" : "error", error }));
    }
  }, [identity, conversationId, around, open, current, update, remember, afterArrival]);

  useEffect(() => {
    load();
  }, [load]);

  // ---- polling and live sync ---------------------------------------------------------------

  /**
   * One background sync. Fallback (Pusher not connected): `changes` (edits/deletions since the
   * cursor), new messages with `after`, and every third time the conversation. While Pusher is
   * connected (FQ9-c option B): no `changes` or `after`; only the conversation, once a minute
   * (online status, key version, system lines). `forceAfter` runs once on reconnect to catch up on
   * messages, edits and conversation state missed while offline.
   */
  const sync = useCallback(async (forceAfter = false) => {
    const mine = session.current;
    const { status, conversation, messages, hasMoreAfter } = viewRef.current;
    if (status !== "ready") return;
    const id = conversation.id;
    const count = ++poll.current.count;
    // While a message is being sent, its copy from `after` would show twice: wait for the answer
    const sending = messages.some((m) => m.status === "sending");
    const fetchAfter = forceAfter ? !hasMoreAfter && !sending : !live && !hasMoreAfter && !sending;
    const fetchChanges = (forceAfter || !live) && Boolean(poll.current.since);
    const wantsConversation = live || forceAfter || count % CONVERSATION_EVERY === 0;

    const [changes, page, fresh] = await Promise.all([
      fetchChanges ? getMessageChanges(id, poll.current.since) : null,
      fetchAfter ? getMessages(id, { after: newestId(messages) ?? 0, limit: AFTER_LIMIT }) : null,
      wantsConversation ? fetchConversation(id) : null,
    ]).catch((error) => {
      const code = error?.response?.status;
      if (code === 404 || code === 403) current(mine, () => update({ status: "not-found", error }));
      throw error;
    });

    const keyed = fresh ?? conversation;
    const arrived = page ? await open(keyed, page.data) : [];
    const changed = changes ? await open(keyed, changes.data) : [];
    current(mine, () => {
      if (changes) poll.current.since = changes.server_time;
      update((v) => ({
        conversation: fresh ? { ...fresh, last_read_message_id: Math.max(fresh.last_read_message_id ?? 0, v.conversation.last_read_message_id ?? 0) } : v.conversation,
        messages: applyChanges(merge(v.messages, arrived), changed),
        hasMoreAfter: page ? page.meta.has_more_after : v.hasMoreAfter,
      }));
      remember([...arrived, ...changed]);
    });
    if (mine === session.current && (arrived.length || fresh)) await afterArrival(mine, keyed, arrived);
  }, [live, fetchConversation, open, current, update, remember, afterArrival]);

  /**
   * One-shot `changes` refresh while live (FE-6.2.3, FQ9-c option B): other people's edits arrive
   * as `ConversationUpdated` `message_edited` on `private-user.{id}` and have no thread event, so
   * the thread asks for the changes once instead of polling `changes` every 4 s.
   */
  const refreshChanges = useCallback(async () => {
    const mine = session.current;
    const { status, conversation } = viewRef.current;
    const since = poll.current.since;
    if (status !== "ready" || !since) return;
    try {
      const changes = await getMessageChanges(conversation.id, since);
      const changed = await open(conversation, changes.data);
      current(mine, () => {
        poll.current.since = changes.server_time;
        update((v) => ({ messages: applyChanges(v.messages, changed) }));
        remember(changed);
      });
    } catch {
      // The next fallback poll / reconnect catches up.
    }
  }, [open, current, update, remember]);

  const tick = useCallback(() => sync(false), [sync]);

  usePolling(tick, live ? LIVE_CONVERSATION_POLL_MS : POLL_MS, view.status === "ready");

  // Catch up once when the Pusher connection comes up: fetch what arrived while connecting,
  // including new messages with `after`, which live mode otherwise leaves to the events.
  const wasLive = useRef(live);
  useEffect(() => {
    if (live && !wasLive.current) sync(true).catch(() => {});
    wasLive.current = live;
  }, [live, sync]);

  // ---- paging and jumping ------------------------------------------------------------------

  const loadOlder = useCallback(async () => {
    const mine = session.current;
    const { status, conversation, messages, hasMoreBefore } = viewRef.current;
    const oldest = messages.find((m) => m.id)?.id;
    if (status !== "ready" || !hasMoreBefore || !oldest || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const page = await getMessages(conversation.id, { before: oldest, limit: MESSAGES_MORE_SIZE });
      const older = (await open(conversation, page.data)).reverse();
      current(mine, () => {
        update((v) => ({ messages: merge(v.messages, older), hasMoreBefore: page.meta.has_more_before }));
        remember(older);
      });
    } finally {
      setLoadingOlder(false);
    }
  }, [loadingOlder, open, current, update, remember]);

  const loadNewer = useCallback(async () => {
    const mine = session.current;
    const { status, conversation, messages, hasMoreAfter } = viewRef.current;
    if (status !== "ready" || !hasMoreAfter || loadingNewer) return;
    setLoadingNewer(true);
    try {
      const page = await getMessages(conversation.id, { after: newestId(messages) ?? 0, limit: MESSAGES_PAGE_SIZE });
      const newer = await open(conversation, page.data);
      current(mine, () => {
        update((v) => ({ messages: merge(v.messages, newer), hasMoreAfter: page.meta.has_more_after }));
        remember(newer);
      });
      if (!page.meta.has_more_after) await readNow(mine);
    } finally {
      setLoadingNewer(false);
    }
  }, [loadingNewer, open, current, update, remember, readNow]);

  /** Makes sure `messageId` is loaded (the page around it if not). → false if it can't be shown. */
  const jumpTo = useCallback(
    async (messageId) => {
      const mine = session.current;
      const { status, conversation, messages } = viewRef.current;
      if (status !== "ready") return false;
      if (messages.some((m) => m.id === messageId)) return true;
      try {
        const page = await getMessages(conversation.id, { around: messageId, limit: MESSAGES_PAGE_SIZE });
        const shown = (await open(conversation, page.data)).reverse();
        if (mine !== session.current) return false;
        update((v) => ({
          messages: [...shown, ...v.messages.filter((m) => !m.id)], // keep messages being sent
          hasMoreBefore: page.meta.has_more_before,
          hasMoreAfter: page.meta.has_more_after,
        }));
        remember(shown);
        return true;
      } catch {
        return false; // deleted, or hidden for me
      }
    },
    [open, update, remember],
  );

  // ---- sending -----------------------------------------------------------------------------

  const patchLocal = useCallback(
    (localId, change) => update((v) => ({ messages: v.messages.map((m) => (m.localId === localId ? { ...m, ...change } : m)) })),
    [update],
  );

  /** Encrypts and sends; on KEY_VERSION_OUTDATED reloads the chat's key and tries once more. */
  const deliver = useCallback(
    async (mine, localId) => {
      const input = inputs.current.get(localId);
      if (!input) return;
      patchLocal(localId, { status: "sending", failure: null, progress: 0 });

      const attempt = async (conversation) => {
        const key = await ring.get(conversation);
        if (!key) throw refusal("NO_KEY");
        const sealed = await sealMessage(key, input);
        const body = {
          ciphertext: sealed.ciphertext,
          iv: sealed.iv,
          key_version: conversation.key_version,
          reply_to_message_id: input.replyTo ?? null,
          listing_type: input.listing?.type ?? null,
          listing_id: input.listing?.id ?? null,
        };
        const onUploadProgress = sealed.blobs.length
          ? (event) => event.total && current(mine, () => patchLocal(localId, { progress: event.loaded / event.total }))
          : undefined;
        // Real-time (FE-4.3): the server broadcasts MessageSent before the POST answer arrives.
        // Remember this message's ciphertext so its own echo is skipped while the optimistic bubble
        // is still "sending"; the response reconciles it instead.
        const fingerprint = `${sealed.ciphertext}:${sealed.iv}`;
        inflight.current.set(localId, fingerprint);
        try {
          const message = await sendMessage(conversation.id, body, sealed.blobs, { onUploadProgress });
          return withContent({ ...message, unreadable: false }, sealed.content);
        } finally {
          if (inflight.current.get(localId) === fingerprint) inflight.current.delete(localId);
        }
      };

      try {
        let message;
        try {
          message = await attempt(viewRef.current.conversation);
        } catch (error) {
          const code = failureCode(error);
          if (code !== "KEY_VERSION_OUTDATED" && code !== "NO_KEY") throw error;
          const fresh = await fetchConversation(viewRef.current.conversation.id);
          current(mine, () => update({ conversation: fresh }));
          message = await attempt(fresh);
        }
        inputs.current.delete(localId);
        current(mine, () => {
          update((v) => ({
            messages: merge(v.messages.filter((m) => m.localId !== localId), [{ ...message, status: "sent" }]),
            // Sending moves my read point to this message (BE-3.4)
            conversation: { ...v.conversation, last_read_message_id: Math.max(v.conversation.last_read_message_id ?? 0, message.id) },
          }));
          remember([message]);
        });
      } catch (error) {
        current(mine, () => patchLocal(localId, { status: "failed", failure: failureCode(error) }));
      }
    },
    [ring, patchLocal, fetchConversation, current, update, remember],
  );

  const send = useCallback(
    ({ text = "", files = [], replyTo = null, listing = null } = {}) => {
      const { status, conversation } = viewRef.current;
      if (status !== "ready") throw refusal("NOT_READY");
      if (text.length > MAX_TEXT_LENGTH) throw refusal("TOO_LONG");
      if (files.length > MAX_ATTACHMENTS) throw refusal("TOO_MANY_FILES");
      if (!text.trim() && !files.length && !listing) throw refusal("EMPTY");

      const localId = `local-${++localCounter}`;
      inputs.current.set(localId, { text, files, replyTo, listing });
      update((v) => ({
        messages: [
          ...v.messages,
          {
            localId,
            id: null,
            conversation_id: conversation.id,
            type: files.length ? "attachment" : "text",
            sender_id: identity.userId,
            is_mine: true,
            text,
            files: files.map((item) => {
              const file = item instanceof Blob ? item : item.file;
              return { id: null, local: file, name: file.name, mime: file.type, plainSize: file.size };
            }),
            reply_to_message_id: replyTo,
            card: null,
            listing,
            attachments: [],
            edited: false,
            deleted: false,
            unreadable: false,
            created_at: new Date().toISOString(),
            status: "sending",
            progress: 0,
            failure: null,
          },
        ],
      }));
      deliver(session.current, localId);
      return localId;
    },
    [identity, update, deliver],
  );

  const retry = useCallback((localId) => deliver(session.current, localId), [deliver]);

  const discard = useCallback(
    (localId) => {
      inputs.current.delete(localId);
      update((v) => ({ messages: v.messages.filter((m) => m.localId !== localId) }));
    },
    [update],
  );

  // ---- edit and delete ---------------------------------------------------------------------

  /** Edits my text message (within 15 minutes; the API refuses otherwise). Rejects on failure. */
  const edit = useCallback(
    async (messageId, text) => {
      const mine = session.current;
      if (text.length > MAX_TEXT_LENGTH) throw refusal("TOO_LONG");
      if (!text.trim()) throw refusal("EMPTY");

      const attempt = async (conversation) => {
        const key = await ring.get(conversation);
        if (!key) throw refusal("NO_KEY");
        const content = { text, attachments: [] }; // only plain text messages can be edited
        const { ciphertext, iv } = await encryptContent(key, content);
        const message = await editMessage(messageId, { ciphertext, iv, key_version: conversation.key_version });
        return withContent({ ...message, unreadable: false }, content);
      };

      let message;
      try {
        message = await attempt(viewRef.current.conversation);
      } catch (error) {
        const code = failureCode(error);
        if (code !== "KEY_VERSION_OUTDATED" && code !== "NO_KEY") throw error;
        const fresh = await fetchConversation(viewRef.current.conversation.id);
        current(mine, () => update({ conversation: fresh }));
        message = await attempt(fresh);
      }
      current(mine, () => {
        update((v) => ({ messages: merge(v.messages, [message]) }));
        remember([message]);
      });
      return message;
    },
    [ring, fetchConversation, current, update, remember],
  );

  /** "me": hide it for me; "everyone": my message, within 60 minutes. Rejects on failure. */
  const remove = useCallback(
    async (messageId, scope) => {
      const mine = session.current;
      const result = await deleteMessage(messageId, scope);
      current(mine, () => {
        update((v) =>
          scope === "me" || !result
            ? { messages: v.messages.filter((m) => m.id !== messageId) }
            : { messages: merge(v.messages, [{ ...result, text: null, files: [], unreadable: false }]) },
        );
      });
      if (identity) deleteMessageRecords(identity.userId, [messageId]).catch(() => {});
      if (!liveRef.current) notifyUnreadChanged();
    },
    [identity, current, update],
  );

  // ---- the chat itself ---------------------------------------------------------------------

  /** Pin, mute or archive. Rejects with the API error (422 PIN_LIMIT). */
  const setState = useCallback(
    async (changes) => {
      const mine = session.current;
      const conversation = await setConversationState(viewRef.current.conversation.id, changes);
      current(mine, () => update((v) => ({ conversation: { ...v.conversation, ...conversation } })));
      if ("muted" in changes && !liveRef.current) notifyUnreadChanged();
    },
    [current, update],
  );

  /**
   * Block or unblock the other person (FE-5.4; BL1, setup in features/moderation/api.js). Calls the
   * moderation API, then refreshes the conversation from the server so `other_user.blocked_by_me`
   * is its answer (if that refresh fails, the block API's boolean is used). The loaded history
   * stays as it is. Rejects with the API error when block/unblock itself fails.
   */
  const setBlocked = useCallback(
    async (blocked) => {
      const mine = session.current;
      const currentConversation = viewRef.current.conversation;
      const otherId = currentConversation?.other_user?.id;
      if (!otherId) return null;
      const answered = blocked ? await blockUser(otherId) : await unblockUser(otherId);
      let fresh = null;
      try {
        fresh = await fetchConversation(currentConversation.id);
      } catch {
        fresh = null; // blocked/unblocked anyway; show the API's answer and let a later refresh catch up
      }
      current(mine, () => {
        update((v) => ({
          conversation: fresh
            ? {
                ...v.conversation,
                ...fresh,
                last_read_message_id: Math.max(fresh.last_read_message_id ?? 0, v.conversation.last_read_message_id ?? 0),
              }
            : {
                ...v.conversation,
                other_user: { ...v.conversation.other_user, blocked_by_me: Boolean(answered) },
              },
        }));
      });
      return answered;
    },
    [fetchConversation, current, update],
  );
  const block = useCallback(() => setBlocked(true), [setBlocked]);
  const unblock = useCallback(() => setBlocked(false), [setBlocked]);

  /** Deletes the chat for me (E4); status becomes "deleted". */
  const deleteChat = useCallback(async () => {
    const mine = session.current;
    const id = viewRef.current.conversation.id;
    await deleteConversation(id);
    current(mine, () => update({ ...EMPTY, status: "deleted" }));
    if (identity) deleteConversationRecords(identity.userId, id).catch(() => {});
    if (!liveRef.current) notifyUnreadChanged();
  }, [identity, current, update]);

  // ---- live events on private-conversation.{id} (FE-4.3) ------------------------------------

  const onLiveMessageSent = async (payload) => {
    const incoming = payload?.message;
    const now = viewRef.current;
    if (!incoming || now.status !== "ready" || incoming.conversation_id !== conversationId) return;
    const mine = incoming.sender_id === identity?.userId;
    const mineSession = session.current;
    // Our own send from this tab: the POST answer adds it (no duplicate optimistic bubble).
    if (mine && [...inflight.current.values()].includes(`${incoming.ciphertext}:${incoming.iv}`)) return;
    // Jumped to old messages: load newer explicitly, like the `after` polling does.
    if (now.hasMoreAfter) return;

    const opened = await openMessage(ring, now.conversation, { ...incoming, is_mine: mine });
    if (mineSession !== session.current) return;
    current(mineSession, () => {
      update((v) => ({
        conversation: mine
          ? { ...v.conversation, last_read_message_id: Math.max(v.conversation.last_read_message_id ?? 0, opened.id) }
          : v.conversation,
        messages: merge(v.messages, [opened]),
      }));
      remember([opened]);
    });
    if (!mine) await afterArrival(mineSession, now.conversation, [opened]);
  };

  const onLiveMessageDeleted = async (payload) => {
    const incoming = payload?.message;
    const now = viewRef.current;
    if (!incoming || now.status !== "ready" || incoming.conversation_id !== conversationId) return;
    // Only messages already shown change in place; older ones load deleted when scrolled to.
    if (!now.messages.some((m) => m.id === incoming.id)) return;

    const mineSession = session.current;
    const opened = await openMessage(ring, now.conversation, {
      ...incoming,
      is_mine: incoming.sender_id === identity?.userId,
    });
    if (mineSession !== session.current) return;
    current(mineSession, () => {
      update((v) => ({
        messages: merge(v.messages, [{ ...opened, text: null, files: [], unreadable: false }]),
      }));
      remember([opened]);
    });
  };

  const onLiveMessagesRead = (payload) => {
    const now = viewRef.current;
    if (!payload || now.status !== "ready" || payload.conversation_id !== conversationId) return;
    const read = Number(payload.last_read_message_id) || 0;
    const own = payload.user_id === identity?.userId;
    if (!own && payload.user_id !== now.conversation.other_user?.id) return;

    const mineSession = session.current;
    current(mineSession, () => {
      update((v) => {
        if (own) {
          const last = Math.max(v.conversation.last_read_message_id ?? 0, read);
          if (last === (v.conversation.last_read_message_id ?? 0)) return {};
          return { conversation: { ...v.conversation, last_read_message_id: last } };
        }
        const last = Math.max(v.conversation.other_last_read_message_id ?? 0, read);
        if (last === (v.conversation.other_last_read_message_id ?? 0)) return {};
        return { conversation: { ...v.conversation, other_last_read_message_id: last } };
      });
    });
  };

  useEchoChannel(
    conversationId ? `conversation.${conversationId}` : null,
    {
      MessageSent: onLiveMessageSent,
      MessageDeleted: onLiveMessageDeleted,
      MessagesRead: onLiveMessagesRead,
    },
    view.status === "ready" && Boolean(identity),
  );

  // FE-6.2.3 (FQ9-c option B): edits have no thread event; `ConversationUpdated` `message_edited`
  // on the user channel runs the one-shot `changes` refresh for this chat.
  const onInboxUpdated = useCallback(
    (payload) => {
      if (payload?.reason !== "message_edited") return;
      if (payload.conversation_id != null && Number(payload.conversation_id) !== Number(conversationId)) return;
      if (viewRef.current.status !== "ready") return;
      refreshChanges();
    },
    [conversationId, refreshChanges],
  );
  useEchoChannel(
    identity ? `user.${identity.userId}` : null,
    { ConversationUpdated: onInboxUpdated },
    view.status === "ready" && Boolean(identity),
  );

  return {
    ...view,
    loadingOlder,
    loadingNewer,
    loadOlder,
    loadNewer,
    jumpTo,
    send,
    retry,
    discard,
    edit,
    remove,
    setState,
    block,
    unblock,
    deleteChat,
    reload: load,
  };
}

/**
 * What went wrong, as a code: the API's refusal code (e.g. "KEY_VERSION_OUTDATED"), our own
 * refusals ("NO_KEY", …), "HTTP_<status>" for other API errors, "NETWORK" when there was no answer.
 * (Axios errors have a `code` of their own, like "ERR_BAD_REQUEST": not the API's.)
 */
function failureCode(error) {
  const apiCode = errorCode(error);
  if (apiCode) return apiCode;
  if (error?.isAxiosError) return error.response ? `HTTP_${error.response.status}` : "NETWORK";
  return error?.code ?? "ERROR";
}

/** The newest message id from the API (messages being sent have none). */
function newestId(messages) {
  for (let i = messages.length - 1; i >= 0; i--) if (messages[i].id) return messages[i].id;
  return null;
}

/** Adds or replaces messages by id; keeps the order (by id), messages being sent last. */
function merge(list, incoming) {
  if (!incoming.length) return list;
  const byId = new Map(list.filter((m) => m.id).map((m) => [m.id, m]));
  incoming.forEach((m) => byId.set(m.id, { ...byId.get(m.id), ...m }));
  const sent = [...byId.values()].sort((a, b) => a.id - b.id);
  return [...sent, ...list.filter((m) => !m.id)];
}

/** Edits and deletions apply only to messages already shown (older ones load changed anyway). */
function applyChanges(list, changed) {
  if (!changed.length) return list;
  const byId = new Map(changed.map((m) => [m.id, m]));
  return list.map((m) => (m.id && byId.has(m.id) ? { ...m, ...byId.get(m.id) } : m));
}

/**
 * Where to start asking for edits and deletions: the newest shown message's time (server clock),
 * else the last message time, else now. After the first answer the server's `server_time` is used.
 */
function startOfChanges(messages, conversation) {
  const newest = [...messages].reverse().find((m) => m.id);
  return newest?.created_at ?? conversation.last_message_at ?? new Date().toISOString();
}
