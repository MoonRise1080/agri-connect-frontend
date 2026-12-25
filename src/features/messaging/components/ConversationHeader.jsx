import { Link } from "react-router-dom";
import { DropdownMenu } from "radix-ui";
import { Archive, ArchiveRestore, ArrowLeft, Ban, Bell, BellOff, CircleCheck, EllipsisVertical, Pin, PinOff, Trash2 } from "lucide-react";
import { useI18n } from "@/i18n/languageContext";
import ChatAvatar from "./ChatAvatar";

/**
 * The top of an open chat (FE-3.5.1; plan §3.2): back to the list (phones), the other person's
 * avatar, name and "Online" (or "typing…" right below the name while they type, FE-4.5; the
 * animated typing bubble sits above the message box in MessageComposer), and a menu: pin, mute,
 * archive, block user / unblock user (FE-5.4, from `other_user.blocked_by_me`), delete chat.
 * `onChange({ pinned | muted | archived })` and `onDelete()` are run by the chat pane; `onBlock()`
 * opens the confirmation there and `onUnblock()` unblocks at once. Reporting is in the message menu.
 * Without a `conversation` yet (loading), the person is taken from `fallback` (the chat in the
 * contact list, when it's there) and there's no menu.
 */
export default function ConversationHeader({ conversation, fallback, onChange, onDelete, onBlock, onUnblock, busy = false, typing = false }) {
  const { t } = useI18n();
  const shown = conversation ?? fallback;
  const other = shown?.other_user;

  const item =
    "flex cursor-pointer select-none items-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium text-gray-800 outline-none data-[highlighted]:bg-green-50 data-[highlighted]:text-green-800 data-[disabled]:cursor-default data-[disabled]:opacity-50";
  const icon = "h-4 w-4";

  return (
    <header className="flex items-center gap-3 border-b border-gray-200 px-3 py-2.5">
      <Link
        to="/messages"
        aria-label={t("messages.back")}
        className="rounded-full p-2 text-gray-600 hover:bg-gray-100 hover:text-gray-900 md:hidden"
      >
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
      </Link>

      {other && (
        <>
          <ChatAvatar url={other.avatar_url} online={other.online} size="sm" onlineLabel={t("messages.online")} />
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-semibold text-gray-900">{other.name}</h2>
            {typing ? (
              <p className="text-xs text-green-700" aria-live="polite">{t("messages.typing")}</p>
            ) : other.online ? (
              <p className="text-xs text-green-700">{t("messages.online")}</p>
            ) : (
              other.district && <p className="truncate text-xs text-gray-500">{other.district}</p>
            )}
          </div>
        </>
      )}
      {!other && <div className="flex-1" />}

      {conversation && (
        <DropdownMenu.Root modal={false}>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              disabled={busy}
              aria-label={t("messages.chatMenu")}
              className="rounded-full p-2 text-gray-600 hover:bg-gray-100 hover:text-gray-900 disabled:opacity-60"
            >
              <EllipsisVertical className="h-5 w-5" aria-hidden="true" />
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={6}
              className="z-50 min-w-48 rounded-lg border border-gray-200 bg-surface p-1 shadow-lg"
            >
              <DropdownMenu.Item className={item} onSelect={() => onChange({ pinned: !conversation.pinned })}>
                {conversation.pinned ? <PinOff className={icon} aria-hidden="true" /> : <Pin className={icon} aria-hidden="true" />}
                {t(conversation.pinned ? "messages.unpin" : "messages.pin")}
              </DropdownMenu.Item>
              <DropdownMenu.Item className={item} onSelect={() => onChange({ muted: !conversation.muted })}>
                {conversation.muted ? <Bell className={icon} aria-hidden="true" /> : <BellOff className={icon} aria-hidden="true" />}
                {t(conversation.muted ? "messages.unmute" : "messages.mute")}
              </DropdownMenu.Item>
              <DropdownMenu.Item className={item} onSelect={() => onChange({ archived: !conversation.archived })}>
                {conversation.archived ? (
                  <ArchiveRestore className={icon} aria-hidden="true" />
                ) : (
                  <Archive className={icon} aria-hidden="true" />
                )}
                {t(conversation.archived ? "messages.unarchive" : "messages.archive")}
              </DropdownMenu.Item>
              <DropdownMenu.Separator className="my-1 h-px bg-gray-200" />
              {other?.blocked_by_me ? (
                <DropdownMenu.Item className={item} onSelect={() => onUnblock?.()}>
                  <CircleCheck className={icon} aria-hidden="true" />
                  {t("messages.unblockUser")}
                </DropdownMenu.Item>
              ) : (
                <DropdownMenu.Item className={item} onSelect={() => onBlock?.()}>
                  <Ban className={icon} aria-hidden="true" />
                  {t("messages.blockUser")}
                </DropdownMenu.Item>
              )}
              <DropdownMenu.Item
                className={`${item} text-red-700 data-[highlighted]:bg-red-50 data-[highlighted]:text-red-700`}
                onSelect={onDelete}
              >
                <Trash2 className={icon} aria-hidden="true" />
                {t("messages.deleteChat")}
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      )}
    </header>
  );
}
