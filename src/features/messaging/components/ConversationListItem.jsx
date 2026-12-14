import { Link } from "react-router-dom";
import { BellOff, Pin } from "lucide-react";
import { useI18n } from "@/i18n/languageContext";
import { formatChatTime } from "@/lib/format";
import { previewOf } from "../preview";
import ChatAvatar from "./ChatAvatar";

/**
 * One chat in the contact list (FE-3.4.3; plan §3.2 "Contact list"): avatar with the online dot,
 * name, one line of the last message, its time, the unread count, pin and mute icons.
 * `conversation` comes from useConversations (with `lastMessage` opened). Opens /messages/:id.
 */
export default function ConversationListItem({ conversation, active = false }) {
  const { t, lang } = useI18n();
  const other = conversation.other_user ?? {};
  const preview = previewOf(conversation.lastMessage, other.name, t);
  const unread = conversation.unread_count ?? 0;
  const time = formatChatTime(conversation.lastMessage?.created_at ?? conversation.last_message_at, lang);

  return (
    <Link
      to={`/messages/${conversation.id}`}
      aria-current={active ? "page" : undefined}
      className={`flex items-center gap-3 px-3 py-3 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-green-600 ${
        active ? "bg-green-50" : "hover:bg-gray-50"
      }`}
    >
      <ChatAvatar url={other.avatar_url} online={other.online} onlineLabel={t("messages.online")} />

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <p className={`min-w-0 flex-1 truncate text-gray-900 ${unread ? "font-bold" : "font-semibold"}`}>{other.name}</p>
          {time && (
            <span className={`shrink-0 text-xs ${unread && !conversation.muted ? "font-semibold text-green-700" : "text-gray-500"}`}>
              {time}
            </span>
          )}
        </div>
        <div className="mt-0.5 flex items-center gap-2">
          <p
            className={`min-w-0 flex-1 truncate text-sm ${preview.muted ? "italic text-gray-500" : unread ? "font-medium text-gray-900" : "text-gray-600"}`}
          >
            {preview.mine && <span className="text-gray-500">{t("messages.you")}</span>}
            {preview.text}
          </p>
          {conversation.muted && <BellOff className="h-4 w-4 shrink-0 text-gray-400" aria-label={t("messages.muted")} />}
          {conversation.pinned && <Pin className="h-4 w-4 shrink-0 text-gray-400" aria-label={t("messages.pinned")} />}
          {unread > 0 && (
            <span
              className={`min-w-5 shrink-0 rounded-full px-1.5 py-0.5 text-center text-xs font-semibold text-white ${
                conversation.muted ? "bg-gray-400" : "bg-green-600"
              }`}
              aria-label={t("messages.unreadCount").replace("{count}", unread)}
            >
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
