import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { MessageCircle, Search, X } from "lucide-react";
import { useI18n } from "@/i18n/languageContext";
import ConversationListItem from "./ConversationListItem";
import SearchResults from "./SearchResults";

const FILTERS = ["all", "buying", "selling", "archived"];
const FILTER_LABELS = {
  all: "messages.filterAll",
  buying: "messages.filterBuying",
  selling: "messages.filterSelling",
  archived: "messages.filterArchived",
};
const EMPTY = {
  all: "messages.emptyAll",
  buying: "messages.emptyBuying",
  selling: "messages.emptySelling",
  archived: "messages.emptyArchived",
};

function ListSkeleton() {
  return (
    <ul aria-hidden="true" className="divide-y divide-gray-100">
      {[0, 1, 2, 3, 4].map((i) => (
        <li key={i} className="flex animate-pulse items-center gap-3 px-3 py-3">
          <span className="h-12 w-12 rounded-full bg-gray-200" />
          <span className="flex-1 space-y-2">
            <span className="block h-3.5 w-2/5 rounded bg-gray-200" />
            <span className="block h-3 w-4/5 rounded bg-gray-100" />
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * The left side of the Messages page (FE-3.4.2): search bar, filters (all / buying / selling /
 * archived), the contact list (pinned first, from the API) or the search results, and the empty
 * states. `list` = useConversations(…), `search` = useMessageSearch(…) results; the page owns the
 * search text and filter.
 */
export default function ConversationSidebar({ list, query, onQueryChange, filter, onFilterChange, messageSearch, activeId }) {
  const { t } = useI18n();
  const sentinel = useRef(null);
  const searching = query.trim().length > 0;
  const { conversations, status, hasMore, loadingMore, loadMore, refresh } = list;

  // Load the next 10 chats when the end of the list scrolls into view. Re-observe when a load
  // finishes so a still-visible footer keeps filling the viewport (it stops at the last page).
  useEffect(() => {
    const node = sentinel.current;
    if (!node || !hasMore || searching) return undefined;
    const observer = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && loadMore());
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, searching, loadingMore, loadMore]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="space-y-3 border-b border-gray-200 p-3">
        <h1 className="px-1 text-xl font-bold text-gray-900">{t("messages.title")}</h1>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder={t("messages.searchPlaceholder")}
            aria-label={t("messages.searchPlaceholder")}
            className="w-full rounded-full border border-gray-300 bg-surface py-2 pl-9 pr-9 text-sm text-gray-900 placeholder:text-gray-500 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/30 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange("")}
              aria-label={t("messages.clearSearch")}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-800"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="flex gap-1.5 overflow-x-auto" role="group" aria-label={t("messages.filterLabel")}>
          {FILTERS.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => onFilterChange(value)}
              className={`shrink-0 rounded-full px-3 py-1 text-sm font-medium transition-colors ${
                filter === value ? "bg-green-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {t(FILTER_LABELS[value])}
            </button>
          ))}
        </div>
      </div>

      <div className="scrollbar-themed min-h-0 flex-1 overflow-y-auto">
        {searching ? (
          <SearchResults
            query={query}
            // The API searches names too; this hides non-matching chats until its answer arrives
            chats={status === "ready" ? conversations.filter((c) => (c.other_user?.name ?? "").toLowerCase().includes(query.trim().toLowerCase())) : []}
            chatsLoading={status === "loading"}
            hits={messageSearch.results}
            searching={messageSearch.searching}
            syncing={messageSearch.syncing}
            activeId={activeId}
          />
        ) : status === "loading" || status === "idle" ? (
          <ListSkeleton />
        ) : status === "error" ? (
          <div className="px-4 py-10 text-center">
            <p className="text-sm text-gray-700">{t("messages.loadError")}</p>
            <button
              type="button"
              onClick={refresh}
              className="mt-3 rounded-md bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              {t("messages.retry")}
            </button>
          </div>
        ) : conversations.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <MessageCircle className="mx-auto h-10 w-10 text-gray-300" aria-hidden="true" />
            <p className="mt-3 font-medium text-gray-800">{t(EMPTY[filter])}</p>
            {filter === "all" && (
              <p className="mt-1 text-sm text-gray-600">
                {t("messages.emptyAllHint")}{" "}
                <Link to="/produce" className="font-medium text-green-700 hover:underline">
                  {t("messages.browseProduce")}
                </Link>
                {" · "}
                <Link to="/equipment" className="font-medium text-green-700 hover:underline">
                  {t("messages.browseEquipment")}
                </Link>
              </p>
            )}
          </div>
        ) : (
          <>
            <ul className="divide-y divide-gray-100">
              {conversations.map((conversation) => (
                <li key={conversation.id}>
                  <ConversationListItem conversation={conversation} active={conversation.id === activeId} />
                </li>
              ))}
            </ul>
            {hasMore && (
              // Scroll paging (decision SP7): the next 10 chats load when this row scrolls into view.
              // While they load it shows a circular spinner; otherwise it stays a button fallback.
              <div ref={sentinel} className="flex items-center justify-center px-3 py-3" aria-live="polite">
                {loadingMore ? (
                  <span role="status" aria-label={t("messages.loading")} className="inline-flex items-center justify-center">
                    <span
                      aria-hidden="true"
                      className="h-5 w-5 animate-spin rounded-full border-2 border-green-600/30 border-t-green-600"
                    />
                  </span>
                ) : (
                  <button type="button" onClick={loadMore} className="text-sm font-medium text-green-700 hover:underline">
                    {t("messages.loadMore")}
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
