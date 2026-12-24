/**
 * Background download of all chat history, for searching message text in the browser
 * (FE-3.3.4; plan §3.2 "Search", E7). Message text is encrypted on the server, so every message
 * is fetched once, decrypted and stored in IndexedDB (cleared on logout). Afterwards each run
 * only fetches what is new, plus edits and deletions (`changes`).
 *
 * Progress per chat is kept in IndexedDB as meta "history:<id>":
 *   { newest, oldest, complete (all older messages fetched), since (server time for `changes`) }
 * and the other person of each chat as meta "contacts" ({ [conversationId]: { name, avatarUrl } }),
 * so search results can name the chat.
 *
 * Only one run at a time. Gentle on the API (FQ9-a): one request at a time, paced so the background
 * download stays well under throttle:api (60 requests/min per user, shared with foreground calls);
 * a 429 pauses the download for a minute, doubling on each further 429 (capped), and the next run
 * continues from the saved progress. It is started lazily on the first search (useMessageSearch).
 * Limits: a message hidden ("delete for me") in another browser stays searchable here until the
 * next login; deleted and cleared chats are removed on each run.
 */
import { getConversations, getMessageChanges, getMessages } from "./api";
import {
  deleteConversationRecords,
  deleteMessageRecords,
  deleteRecordsExcept,
  getMeta,
  saveMessageRecords,
  setMeta,
} from "./crypto/store";
import { createKeyRing, openMessages, searchRecord } from "./messageContent";

const PAGE = 100; // backend messaging.max_page_size
const REQUEST_GAP_MS = 1200; // at most ~50 background requests/min, leaving room for foreground calls
const BACKOFF_START_MS = 60_000;
const BACKOFF_MAX_MS = 10 * 60_000;

let running = null; // { userId, promise }
let nextRequestAt = 0; // when the next history request may go out (paces all runs)
let cooldownUntil = 0; // after a 429: no history request before this time
let backoffMs = 0; // current 429 backoff, reset on the next successful request

/**
 * Starts a run for this user (or joins the one in progress). Resolves when it ends; never rejects.
 * While a 429 backoff is active nothing is fetched.
 */
export function syncHistory(identity) {
  if (Date.now() < cooldownUntil) return Promise.resolve();
  if (running?.userId === identity.userId) return running.promise;
  const promise = run(identity)
    .catch(() => {}) // logout (store inactive), network, 429: the next run continues from progress
    .finally(() => {
      if (running?.promise === promise) running = null;
    });
  running = { userId: identity.userId, promise };
  return promise;
}

/** One history request, spaced from the previous one; a 429 starts/extends the backoff. */
async function request(call) {
  const wait = nextRequestAt - Date.now();
  if (wait > 0) await sleep(wait);
  nextRequestAt = Date.now() + REQUEST_GAP_MS;
  try {
    const result = await call();
    backoffMs = 0;
    return result;
  } catch (error) {
    if (error?.response?.status === 429) {
      backoffMs = backoffMs ? Math.min(BACKOFF_MAX_MS, backoffMs * 2) : BACKOFF_START_MS;
      cooldownUntil = Date.now() + backoffMs;
    }
    throw error;
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function run(identity) {
  const userId = identity.userId;
  const ring = createKeyRing(identity);
  const conversations = [...(await allConversations("all")), ...(await allConversations("archived"))];
  await deleteRecordsExcept(userId, new Set(conversations.map((c) => c.id)));
  await setMeta(
    userId,
    "contacts",
    Object.fromEntries(conversations.map((c) => [c.id, { name: c.other_user?.name ?? "", avatarUrl: c.other_user?.avatar_url ?? null }])),
  );

  for (const conversation of conversations) {
    await syncConversation(userId, ring, conversation);
  }
}

async function allConversations(filter) {
  const list = [];
  for (let page = 1; ; page++) {
    const { data, pagination } = await request(() => getConversations({ filter, page, perPage: 50 }));
    list.push(...data);
    if (page >= (pagination?.last_page ?? 1)) return list;
  }
}

async function syncConversation(userId, ring, conversation) {
  const id = conversation.id;
  const metaKey = `history:${id}`;
  const progress = (await getMeta(userId, metaKey)) ?? { newest: null, oldest: null, complete: false, since: null };
  const store = async (messages) => {
    const opened = await openMessages(ring, conversation, messages);
    await saveMessageRecords(userId, opened.map(searchRecord).filter(Boolean));
    await deleteMessageRecords(userId, opened.filter((m) => m.deleted).map((m) => m.id));
    return opened;
  };
  const save = () => setMeta(userId, metaKey, progress);

  if (conversation.cleared_up_to_message_id) {
    await deleteConversationRecords(userId, id, conversation.cleared_up_to_message_id);
  }

  // Edits and deletions since the last run
  if (progress.since) {
    const changes = await request(() => getMessageChanges(id, progress.since));
    await store(changes.data);
    progress.since = changes.server_time;
    await save();
  }

  // New messages (first run: the newest page)
  if (conversation.last_message && conversation.last_message.id > (progress.newest ?? 0)) {
    for (;;) {
      const params = progress.newest ? { after: progress.newest, limit: PAGE } : { limit: PAGE };
      const page = await request(() => getMessages(id, params));
      const opened = await store(page.data);
      if (opened.length) {
        const ids = opened.map((m) => m.id);
        progress.newest = Math.max(progress.newest ?? 0, ...ids);
        progress.oldest = Math.min(progress.oldest ?? Infinity, ...ids);
        if (!progress.since) progress.since = opened.reduce((t, m) => (m.created_at > t ? m.created_at : t), "");
        if (!params.after) progress.complete = !page.meta.has_more_before;
      }
      await save();
      if (!params.after || !page.meta.has_more_after || !opened.length) break;
    }
  }

  // Older messages, until the first one
  while (!progress.complete && progress.oldest) {
    const page = await request(() => getMessages(id, { before: progress.oldest, limit: PAGE }));
    const opened = await store(page.data);
    if (opened.length) progress.oldest = Math.min(progress.oldest, ...opened.map((m) => m.id));
    progress.complete = !page.meta.has_more_before || !opened.length;
    await save();
  }
}
