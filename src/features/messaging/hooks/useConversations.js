import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { INBOX_MORE_SIZE, INBOX_PAGE_SIZE } from "@/constants/messaging";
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
const REFRESH_DEBOUNCE_MS = 400; // FQ9-b: bursts of refresh triggers become one quiet inbox load
const MAX_PER_PAGE = 50; // backend messaging.inbox_max_per_page

/** Whether the API's pagination says there are chats after `page`. */
function hasMorePages(pagination, page) {
  const current = pagination?.current_page ?? page;
  const last = pagination?.last_page ?? current;
  return current < last;
}

/**
 * The contact list (FE-3.3.2; plan §3.2 "Contact list"). Needs the chat keys (status "ready").
 * Name search goes to the API (message text: useMessageSearch). Polls every 30 s while visible;
 * `refresh()` is debounced (FE-6.2.2, FQ9-b) so a burst of triggers makes one quiet reload 400 ms
 * later, and resolves once that load has finished.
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
  const loaded = useRef(0); // chats loaded for the current search / filter
  const moreBusy = useRef(false); // one loadMore at a time
  const checked = useRef(new Set()); // conversations already checked for an outdated key
  const refreshTimer = useRef(null);
  const refreshWaiters = useRef([]);

  const cancelScheduledRefresh = useCallback(() => {
    if (refreshTimer.current != null) {
      clearTimeout(refreshTimer.current);
      refreshTimer.current = null;
    }
    const waiters = refreshWaiters.current;
    refreshWaiters.current = [];
    waiters.forEach((resolve) => resolve());
  }, []);

  useEffect(() => () => cancelScheduledRefresh(), [cancelScheduledRefresh]);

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

  /**
   * Loads the first `total` chats from the start (used by the first load and refresh, which keeps
   * as many chats as are shown). Up to 50 chats that is one call (`per_page=20` at first). More
   * than 50: the first 50 in one call, then steps of 10 whose `page` matches the offset
   * (`page = offset / 10 + 1`), so the API's page / per_page arithmetic stays exact.
   */
  const fetchFirst = useCallback(
    async (total) => {
      const goal = Math.max(INBOX_PAGE_SIZE, Math.ceil(total / INBOX_MORE_SIZE) * INBOX_MORE_SIZE);
      if (goal <= MAX_PER_PAGE) {
        const first = await getConversations({ search: query, filter, page: 1, perPage: goal });
        return { data: first.data, hasMore: hasMorePages(first.pagination, 1) };
      }
      const first = await getConversations({ search: query, filter, page: 1, perPage: MAX_PER_PAGE });
      let data = first.data;
      let hasMore = hasMorePages(first.pagination, 1);
      for (let offset = MAX_PER_PAGE; hasMore && offset < goal && data.length === offset; offset += INBOX_MORE_SIZE) {
        const page = offset / INBOX_MORE_SIZE + 1;
        const next = await getConversations({ search: query, filter, page, perPage: INBOX_MORE_SIZE });
        data = data.concat(next.data);
        hasMore = hasMorePages(next.pagination, page);
      }
      return { data: data.slice(0, goal), hasMore };
    },
    [query, filter],
  );

  const load = useCallback(
    async (count, { quiet = false } = {}) => {
      const id = ++request.current;
      if (!quiet) update({ status: "loading", error: null });
      try {
        const { data, hasMore } = await fetchFirst(count);
        const conversations = await decorate(data);
        if (id !== request.current) return;
        loaded.current = conversations.length;
        update({ conversations: unique(conversations), status: "ready", error: null, hasMore });
      } catch (error) {
        if (id !== request.current) return;
        if (!quiet || listRef.current.status !== "ready") update({ status: "error", error });
      }
    },
    [fetchFirst, decorate, update],
  );

  useEffect(() => {
    cancelScheduledRefresh();
    request.current++;
    loaded.current = 0;
    checked.current = new Set();
    if (!identity) {
      update({ conversations: [], status: "idle", error: null, hasMore: false });
      return;
    }
    load(INBOX_PAGE_SIZE);
  }, [identity, load, update, cancelScheduledRefresh]);

  /**
   * Quiet inbox reload (as many chats as are shown), debounced (FQ9-b): callers in the same 400 ms
   * burst share one load. The returned promise resolves when that load finishes or is cancelled.
   */
  const refresh = useCallback(() => {
    if (!identity) return Promise.resolve();
    return new Promise((resolve) => {
      refreshWaiters.current.push(resolve);
      if (refreshTimer.current != null) return;
      refreshTimer.current = setTimeout(() => {
        refreshTimer.current = null;
        const waiters = refreshWaiters.current;
        refreshWaiters.current = [];
        Promise.resolve(load(Math.max(INBOX_PAGE_SIZE, loaded.current), { quiet: true }))
          .catch(() => {})
          .finally(() => waiters.forEach((done) => done()));
      }, REFRESH_DEBOUNCE_MS);
    });
  }, [identity, load]);

  // Real-time (FE-4.4): any change to this user's inbox (new message, edit, delete, read, state,
  // deleted chat) arrives as ConversationUpdated on private-user.{id}; the debounced quiet
  // refresh (FQ9-b) keeps the order, previews and unread counts up to date. Polling every 30 s is
  // only the fallback when Pusher is unreachable or not configured.
  const live = useEchoConnected(Boolean(identity));
  const liveRef = useRef(live);
  useEffect(() => {
    liveRef.current = live;
  }, [live]);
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

  /**
   * Scroll paging (decision SP7): appends the next 10 chats (`per_page=10`, the page that starts
   * at offset = chats already loaded) instead of fetching everything again. A refresh that starts
   * meanwhile wins: its answer replaces the list and this one is dropped.
   */
  const loadMore = useCallback(async () => {
    const current = listRef.current;
    if (!current.hasMore || moreBusy.current || current.status !== "ready") return;
    const id = request.current;
    const offset = loaded.current;
    const page = Math.floor(offset / INBOX_MORE_SIZE) + 1;
    moreBusy.current = true;
    setLoadingMore(true);
    try {
      const next = await getConversations({ search: query, filter, page, perPage: INBOX_MORE_SIZE });
      const more = await decorate(next.data);
      if (id !== request.current) return;
      loaded.current = offset + next.data.length;
      update({
        conversations: unique([...listRef.current.conversations, ...more]),
        hasMore: hasMorePages(next.pagination, page),
      });
    } catch {
      // Keep what is shown; the next scroll or refresh tries again.
    } finally {
      moreBusy.current = false;
      setLoadingMore(false);
    }
  }, [decorate, filter, query, update]);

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
      if ("muted" in changes && !liveRef.current) notifyUnreadChanged();
      await refresh(); // order (pinned first) and the filters come from the API
    },
    [update, refresh],
  );

  const remove = useCallback(
    async (id) => {
      await deleteConversation(id);
      update({ conversations: listRef.current.conversations.filter((c) => c.id !== id) });
      if (!liveRef.current) notifyUnreadChanged();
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
