import { Link, useLocation } from "react-router-dom";
import { MessageCircle } from "lucide-react";
import { useI18n } from "@/i18n/languageContext";
import useUnreadCount from "../hooks/useUnreadCount";

/**
 * The Messages button in the navbar with the unread count (FE-3.7.1; plan §3.2). For logged-in
 * users only (the navbar shows it then). The count comes from the API: muted and deleted chats
 * aren't counted, archived ones are (E19). Updated every 30 s and at once when a chat is read.
 * Shown on every screen size, since phones have no other way to the Messages page.
 */
export default function UnreadBadge() {
  const { t } = useI18n();
  const { pathname } = useLocation();
  const { count } = useUnreadCount();
  const active = pathname === "/messages" || pathname.startsWith("/messages/");
  const label = count > 0 ? t("nav.messagesUnread").replace("{count}", count) : t("nav.messages");

  return (
    <Link
      to="/messages"
      aria-label={label}
      title={label}
      aria-current={active ? "page" : undefined}
      className={`relative inline-flex h-9 w-9 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600/60 ${
        active ? "bg-green-50 text-green-700" : "text-gray-600 hover:bg-green-50 hover:text-green-700"
      }`}
    >
      <MessageCircle className="h-5 w-5" aria-hidden="true" />
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute -right-0.5 -top-0.5 min-w-5 rounded-full border-2 border-surface bg-danger-600 px-1 text-center text-[11px] font-bold leading-4 text-white"
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
