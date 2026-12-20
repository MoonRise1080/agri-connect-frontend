import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { INBOX_PAGE_SIZE } from "@/constants/messaging";
import { deleteConversation, getConversations, setConversationState } from "../api";
import { deleteConversationRecords } from "../crypto/store";
import { upToDateConversation } from "../keyUpkeep";
import { createKeyRing, openMessage } from "../messageContent";
import { useMessagingKeys } from "../messagingKeysContext";
import { notifyUnreadChanged } from "../unreadEvents";
import { useEchoChannel, useEchoConnected } from "./useEcho";
import usePolling from "./usePolling";

const POLL_MS = 30_000;
const SEARCH_DELAY_MS = 300;
const MAX_PER_PAGE = 50; // backend messaging.inbox_max_per_page

/**
 * The contact list (FE-3.3.2; plan §3.2 "Contact list"). Needs the chat keys (status "ready").
 * Name search goes to the API (message text: useMessageSearch). Polls every 30 s while visible.
 *
 * Each conversation is the API's plus `lastMessage`: its last message opened (messageContent.js)
 * for the preview line, or null.
 *
 * → { conversations, status ("idle" | "loading" | "ready" | "error"), error, hasMore, loadingMore,
 *     loadMore, refresh, setState(id, { pinned?, muted?, archived? }), remove(id) }
 * setState rejects with the API error (422 PIN_LIMIT: 3 pinned chats); remove deletes the chat for me.
 */
export default function useConversations({ search = "", filter = "all" } = {}) {
  const { identity } = useMessagingKeys();
  const ring = useMemo(() => (identity ? createKeyRing(identity) : null), [identity]);
  const [query, setQuery] = useState(search.trim());
  const [list, setList] = useState({ conversations: [], status: "idle", error: null, hasMore: false });
  const [loadingMore, setLoadingMore] = useState(false);
  const listRef = useRef(list);
  const request = useRef(0); // ignores answers to outdated requests
  const pages = useRef(0); // pages loaded
  const checked = useRef(new Set()); // conversations already checked for an outdated key

  const update = useCallback((change) => {
    listRef.current = { ...listRef.current, ...change };
    setList(listRef.current);
  }, []);

  // Typing in the search bar: ask the API once typing pauses
  useEffect(() => {
    const value = search.trim();
    const timer = setTimeout(() => setQuery(value), value ? SEARCH_DELAY_MS : 0);
    return () => clearTimeout(timer);
  }, [search]);

  const decorate = useCallback(
    async (conversations) => {
      const fresh = await Promise.all(conversations.map(async (c) => {
        // My copy of the key is from before a reset of mine: renew it once per session
        if (!checked.current.has(c.id)) {
          checked.current.add(c.id);
          c = await upToDateConversation(identity, c).catch(() => c);
        }
        return { ...c, lastMessage: c.last_message ? await openMessage(ring, c, c.last_message) : null };
      }));
      return fresh;
    },
    [identity, ring],
  );

  /** Loads `count` pages from the first (a refresh keeps as many as are shown). */
  const fetchPages = useCallback(
    async (count) => {
      const perPage = Math.min(MAX_PER_PAGE, INBOX_PAGE_SIZE * count);
      const first = await getConversations({ search: query, filter, page: 1, perPage });
      let data = first.data;
      let page = 1;
      const last = first.pagination?.last_page ?? 1;
      // More than 50 shown: the rest in pages of 50
      while (data.length < INBOX_PAGE_SIZE * count && page < last) {
        page += 1;
        const next = await getConversations({ search: query, filter, page, perPage });
        data = data.concat(next.data);
      }
      return { data, hasMore: page < last };
    },
    [query, filter],
  );

  const load = useCallback(
    async (count, { quiet = false } = {}) => {
      const id = ++request.current;
      if (!quiet) update({ status: "loading", error: null });
      try {
        const { data, hasMore } = await fetchPages(count);
        const conversations = await decorate(data);
        if (id !== request.current) return;
        pages.current = count;
        update({ conversations: unique(conversations), status: "ready", error: null, hasMore });
      } catch (error) {
        if (id !== request.current) return;
        if (!quiet || listRef.current.status !== "ready") update({ status: "error", error });
      }
    },
    [fetchPages, decorate, update],
  );

  useEffect(() => {
    request.current++;
    pages.current = 0;
    checked.current = new Set();
    if (!identity) {
      update({ conversations: [], status: "idle", error: null, hasMore: false });
      return;
    }
    load(1);
  }, [identity, load, update]);

  const refresh = useCallback(() => (identity ? load(Math.max(1, pages.current), { quiet: true }) : undefined), [identity, load]);

  // Real-time (FE-4.4): any change to this user's inbox (new message, edit, delete, read, state,
  // deleted chat) arrives as ConversationUpdated on private-user.{id}; quiet refresh keeps the
  // order, previews and unread counts up to date. Polling every 30 s is only the fallback when
  // Pusher is unreachable or not configured.
  const live = useEchoConnected(Boolean(identity));
  const onConversationUpdated = useCallback(() => {
    if (listRef.current.status === "ready") refresh();
  }, [refresh]);
  useEchoChannel(
    identity ? `user.${identity.userId}` : null,
    { ConversationUpdated: onConversationUpdated },
    Boolean(identity),
  );

  // Catch up once when the connection comes up (events may have been missed while connecting).
  const wasLive = useRef(live);
  useEffect(() => {
    if (live && !wasLive.current && identity) refresh();
    wasLive.current = live;
  }, [live, identity, refresh]);

  usePolling(refresh, POLL_MS, Boolean(identity) && list.status === "ready" && !live);

  const loadMore = useCallback(async () => {
    if (!listRef.current.hasMore || loadingMore || listRef.current.status !== "ready") return;
    setLoadingMore(true);
    try {
      await load(pages.current + 1, { quiet: true });
    } finally {
      setLoadingMore(false);
    }
  }, [load, loadingMore]);

  const setState = useCallback(
    async (id, changes) => {
      const before = listRef.current.conversations;
      update({ conversations: before.map((c) => (c.id === id ? { ...c, ...changes } : c)) });
      try {
        await setConversationState(id, changes);
      } catch (error) {
        update({ conversations: before });
        throw error;
      }
      if ("muted" in changes) notifyUnreadChanged();
      await refresh(); // order (pinned first) and the filters come from the API
    },
    [update, refresh],
  );

  const remove = useCallback(
    async (id) => {
      await deleteConversation(id);
      update({ conversations: listRef.current.conversations.filter((c) => c.id !== id) });
      notifyUnreadChanged();
      if (identity) deleteConversationRecords(identity.userId, id).catch(() => {});
    },
    [identity, update],
  );

  return { ...list, loadingMore, loadMore, refresh, setState, remove };
}

function unique(conversations) {
  const seen = new Set();
  return conversations.filter((c) => !seen.has(c.id) && seen.add(c.id));
}
