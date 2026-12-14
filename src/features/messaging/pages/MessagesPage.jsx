import { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { Loader2, LockKeyhole, MessageCircle } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import { useI18n } from "@/i18n/languageContext";
import useConversations from "../hooks/useConversations";
import useMessageSearch from "../hooks/useMessageSearch";
import { useMessagingKeys } from "../messagingKeysContext";
import ChatPane from "../components/ChatPane";
import ConversationSidebar from "../components/ConversationSidebar";

/** Shown instead of the chats until this browser has the chat keys (setup or PIN, FE-3.2). */
function KeysGate({ status, onOpen }) {
  const { t } = useI18n();
  if (status === "idle" || status === "loading") {
    return (
      <div className="flex flex-1 items-center justify-center text-gray-500" role="status">
        <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
        <span className="sr-only">{t("messages.loading")}</span>
      </div>
    );
  }
  const kind = status === "off" ? "off" : status === "locked" ? "locked" : "error";
  const Icon = kind === "locked" ? LockKeyhole : MessageCircle;
  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <div className="max-w-sm text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-50 text-green-700">
          <Icon className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-lg font-semibold text-gray-900">{t(`messages.${kind}Title`)}</h1>
        <p className="mt-1 text-sm text-gray-600">{t(`messages.${kind}Text`)}</p>
        <button
          type="button"
          onClick={onOpen}
          className="mt-5 rounded-md bg-green-600 px-5 py-2.5 font-semibold text-white hover:bg-brand-700"
        >
          {t(`messages.${kind}Action`)}
        </button>
      </div>
    </div>
  );
}

/**
 * /messages and /messages/:id (FE-3.4.1; plan §3.2). Desktop: the contact list on the left, the
 * open chat on the right. Phones: the list at /messages, the chat at /messages/:id with a back
 * button. `?message=<id>` (from search) opens the chat at that message (ChatPane, FE-3.5).
 *
 * Asks for the chat keys on arrival (setup or PIN dialog); closing the dialog leaves a button to
 * try again. The page fills the window below the navbar; only the list and the chat scroll.
 */
export default function MessagesPage() {
  const { t } = useI18n();
  const { id } = useParams();
  const [params] = useSearchParams();
  const conversationId = id && /^\d+$/.test(id) ? Number(id) : null;
  const jumpTo = Number(params.get("message")) || null;
  const { status, requestKeys } = useMessagingKeys();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const list = useConversations({ search: query, filter });
  const messageSearch = useMessageSearch(query);
  const asked = useRef(false);

  // Coming here is the moment to set up chat or enter the PIN (MQ2): ask once, then the gate's button
  useEffect(() => {
    if ((status === "off" || status === "locked") && !asked.current) {
      asked.current = true;
      requestKeys().catch(() => {});
    }
  }, [status, requestKeys]);

  const active = list.conversations.find((c) => c.id === conversationId) ?? null;

  return (
    <div className="flex h-dvh flex-col bg-page">
      <Navbar />
      <main className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 md:p-4">
        <div className="flex min-h-0 w-full overflow-hidden bg-surface md:rounded-xl md:border md:border-gray-200 md:shadow-sm">
          {status !== "ready" ? (
            <KeysGate status={status} onOpen={() => requestKeys().catch(() => {})} />
          ) : (
            <>
              <aside
                aria-label={t("messages.title")}
                className={`${conversationId ? "hidden md:flex" : "flex"} w-full min-h-0 flex-col md:w-[340px] md:shrink-0 md:border-r md:border-gray-200`}
              >
                <ConversationSidebar
                  list={list}
                  query={query}
                  onQueryChange={setQuery}
                  filter={filter}
                  onFilterChange={setFilter}
                  messageSearch={messageSearch}
                  activeId={conversationId}
                />
              </aside>
              <section className={`${conversationId ? "flex" : "hidden md:flex"} min-h-0 min-w-0 flex-1 flex-col`}>
                {conversationId ? (
                  <ChatPane
                    key={`${conversationId}:${jumpTo}`}
                    conversationId={conversationId}
                    jumpTo={jumpTo}
                    fallback={active}
                    onListChanged={list.refresh}
                  />
                ) : (
                  <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center text-gray-500">
                    <MessageCircle className="h-12 w-12 text-gray-300" aria-hidden="true" />
                    <p className="text-sm">{t("messages.pickChat")}</p>
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
