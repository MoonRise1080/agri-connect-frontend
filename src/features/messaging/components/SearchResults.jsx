import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useI18n } from "@/i18n/languageContext";
import { formatChatTime } from "@/lib/format";
import ChatAvatar from "./ChatAvatar";
import ConversationListItem from "./ConversationListItem";

/** The snippet with the searched words in bold (plain text: no HTML from messages). */
function Highlighted({ text, query }) {
  const needle = query.trim().toLowerCase();
  const at = needle ? text.toLowerCase().indexOf(needle) : -1;
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <mark className="rounded bg-yellow-100 px-0.5 font-semibold text-gray-900">{text.slice(at, at + needle.length)}</mark>
      {text.slice(at + needle.length)}
    </>
  );
}

/**
 * Search in the Messages page (FE-3.4.4; plan §3.2 "Search", E7): chats whose name matches (the
 * API) and messages whose text matches (searched in this browser, useMessageSearch). A message
 * opens its chat at that message (`/messages/:id?message=<messageId>`).
 */
export default function SearchResults({ query, chats, chatsLoading, hits, searching, syncing, activeId }) {
  const { t, lang } = useI18n();
  const busy = chatsLoading || searching;
  const nothing = !busy && !chats.length && !hits.length;

  return (
    <div aria-live="polite">
      {chats.length > 0 && (
        <section>
          <h3 className="px-3 pb-1 pt-3 text-xs font-semibold uppercase tracking-wide text-gray-500">{t("messages.searchChats")}</h3>
          <ul className="divide-y divide-gray-100">
            {chats.map((conversation) => (
              <li key={conversation.id}>
                <ConversationListItem conversation={conversation} active={conversation.id === activeId} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {hits.length > 0 && (
        <section>
          <h3 className="px-3 pb-1 pt-3 text-xs font-semibold uppercase tracking-wide text-gray-500">{t("messages.searchMessages")}</h3>
          <ul className="divide-y divide-gray-100">
            {hits.map((hit) => (
              <li key={hit.messageId}>
                <Link
                  to={`/messages/${hit.conversationId}?message=${hit.messageId}`}
                  className="flex items-start gap-3 px-3 py-3 hover:bg-gray-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-green-600"
                >
                  <ChatAvatar url={hit.avatarUrl} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <p className="min-w-0 flex-1 truncate text-sm font-semibold text-gray-900">{hit.name}</p>
                      <span className="shrink-0 text-xs text-gray-500">{formatChatTime(hit.createdAt, lang)}</span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 break-words text-sm text-gray-600">
                      {hit.mine && <span className="text-gray-500">{t("messages.you")}</span>}
                      <Highlighted text={hit.snippet} query={query} />
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {busy && (
        <p className="flex items-center gap-2 px-3 py-4 text-sm text-gray-500">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          {t("messages.searching")}
        </p>
      )}
      {nothing && (
        <p className="px-3 py-6 text-center text-sm text-gray-600">{t("messages.searchNone").replace("{query}", query.trim())}</p>
      )}
      {syncing && !busy && <p className="px-3 pb-4 text-center text-xs text-gray-500">{t("messages.syncing")}</p>}
    </div>
  );
}
