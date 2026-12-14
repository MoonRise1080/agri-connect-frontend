import { useEffect, useRef, useState } from "react";
import { findMessageRecords, getMeta } from "../crypto/store";
import { syncHistory } from "../historySync";
import { useMessagingKeys } from "../messagingKeysContext";

const SYNC_EVERY_MS = 5 * 60_000;
const SYNC_ON_SEARCH_MS = 60_000; // a search catches up if the last download is older than this
const SEARCH_DELAY_MS = 250;
const MAX_RESULTS = 50;
const SNIPPET_CHARS = 40; // on each side of the match

/**
 * Searching message text (FE-3.3.4; plan §3.2 "Search", E7). Message text is only readable in the
 * browser, so this searches the decrypted messages in IndexedDB. While mounted (the Messages page)
 * it keeps the history download going (historySync.js): at once, every 5 minutes, and when a
 * search starts more than a minute after the last download (new chats become searchable).
 *
 * Matches words, sentences and numbers, ignoring case, extra spaces and thousands separators
 * ("1,200" finds "1200"). File names count too.
 *
 * → { results: [{ messageId, conversationId, name, avatarUrl, mine, snippet, createdAt }]
 *     (newest first, at most 50; name / avatarUrl of the other person, from the last download),
 *     searching, syncing }
 */
export default function useMessageSearch(query) {
  const { identity } = useMessagingKeys();
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [synced, setSynced] = useState(0); // bumps after each download, to search again
  const sync = useRef({ run: null, startedAt: 0 });

  useEffect(() => {
    if (!identity) return undefined;
    let active = true;
    const state = sync.current;
    const run = () => {
      state.startedAt = Date.now();
      setSyncing(true);
      syncHistory(identity).then(() => {
        if (!active) return;
        setSyncing(false);
        setSynced((n) => n + 1);
      });
    };
    state.run = run;
    run();
    const timer = setInterval(() => document.visibilityState === "visible" && run(), SYNC_EVERY_MS);
    return () => {
      active = false;
      state.run = null;
      clearInterval(timer);
    };
  }, [identity]);

  const needle = normalize(query ?? "");
  const searchingNow = Boolean(needle);

  useEffect(() => {
    if (searchingNow && Date.now() - sync.current.startedAt > SYNC_ON_SEARCH_MS) sync.current.run?.();
  }, [searchingNow]);

  useEffect(() => {
    if (!identity || !needle) {
      setResults([]);
      setSearching(false);
      return undefined;
    }
    let active = true;
    setSearching(true);
    const timer = setTimeout(async () => {
      const found = await findMessageRecords(
        identity.userId,
        (record) => normalize(`${record.text} ${record.fileNames.join(" ")}`).includes(needle),
        MAX_RESULTS,
      ).catch(() => []);
      const contacts = (await getMeta(identity.userId, "contacts").catch(() => null)) ?? {};
      if (!active) return;
      setResults(
        found.map((record) => ({
          messageId: record.id,
          conversationId: record.conversationId,
          name: contacts[record.conversationId]?.name ?? "",
          avatarUrl: contacts[record.conversationId]?.avatarUrl ?? null,
          mine: record.mine,
          snippet: snippet(record.text || record.fileNames.join(", "), query.trim()),
          createdAt: record.createdAt,
        })),
      );
      setSearching(false);
    }, SEARCH_DELAY_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [identity, needle, query, synced]);

  return { results, searching, syncing };
}

/** Lower case, one space between words, no separators inside numbers. */
function normalize(text) {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/(\d)[,\s](?=\d)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

/** The text around the first plain match (or its start), with "…" where it was cut. */
function snippet(text, query) {
  const flat = text.replace(/\s+/g, " ").trim();
  const at = flat.toLowerCase().indexOf(query.toLowerCase());
  if (at < 0) return flat.length > SNIPPET_CHARS * 2 ? `${flat.slice(0, SNIPPET_CHARS * 2)}…` : flat;
  const start = Math.max(0, at - SNIPPET_CHARS);
  const end = Math.min(flat.length, at + query.length + SNIPPET_CHARS);
  return `${start > 0 ? "…" : ""}${flat.slice(start, end)}${end < flat.length ? "…" : ""}`;
}
