import { DropdownMenu } from "radix-ui";
import {
  Check,
  CheckCheck,
  CircleAlert,
  Clock,
  Copy,
  EllipsisVertical,
  Flag,
  Pencil,
  Reply,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useI18n } from "@/i18n/languageContext";
import { canEdit, canReply, canReportMessage } from "../threadLayout";
import ListingCardMessage from "./ListingCardMessage";
import MessageAttachments from "./MessageAttachments";
import MessageText from "./MessageText";
import ReplyQuote from "./ReplyQuote";

/** A line from the server in the middle of the chat, e.g. "Rahim's security key changed". */
function SystemLine({ message, otherName, myId }) {
  const { t } = useI18n();
  let text = message.body ?? "";
  if (message.event === "key_changed") {
    text =
      message.event_data?.user_id === myId
        ? t("messages.keyChangedMine")
        : t("messages.keyChangedOther").replace("{name}", otherName);
  }
  return (
    <div className="flex justify-center px-3 py-1.5">
      <p className="flex max-w-[90%] items-center gap-1.5 rounded-lg bg-gray-100 px-3 py-1.5 text-center text-xs text-gray-600">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {text}
      </p>
    </div>
  );
}

/**
 * One message in the thread (FE-3.5.4; E11, E6, plan §3.2 "Bubbles"). Mine on the right in green,
 * theirs on the left. The width grows with the text up to a fixed maximum (65% desktop, 80% phones).
 * Shows the quoted reply, the listing card, files (MessageAttachments), text with links, "edited", and on my messages
 * the state: sending (clock), sent (✓), read (✓✓), or not sent (Retry / Remove).
 * No time on bubbles (E5): the thread's time lines do that.
 *
 * Menu: Reply and Edit only when `onReply` / `onEdit` are given (the composer, FE-3.6), Copy text,
 * Report message (only the other person's visible messages; `onReport(message)` opens the shared
 * report dialog, FE-5.2), Delete (`onDelete(message)` opens DeleteMessageDialog).
 */
export default function MessageBubble({
  message,
  otherName,
  myId,
  quoted,
  read = false,
  highlighted = false,
  onQuoteClick,
  onReply,
  onEdit,
  onDelete,
  onReport,
  onRetry,
  onDiscard,
}) {
  const { t } = useI18n();
  if (message.type === "system") return <SystemLine message={message} otherName={otherName} myId={myId} />;

  const mine = Boolean(message.is_mine);
  const failed = message.status === "failed";
  const sending = message.status === "sending";
  const files = message.files ?? [];
  const card = message.card;

  let body;
  if (message.deleted) {
    body = (
      <p className="italic opacity-80">
        {mine ? t("messages.deletedMine") : t("messages.deletedOther").replace("{name}", otherName)}
      </p>
    );
  } else if (message.unreadable) {
    body = <p className="italic opacity-80">{t("messages.unreadableLong")}</p>;
  } else {
    body = (
      <>
        {message.reply_to_message_id && (
          <ReplyQuote
            message={quoted ?? null}
            otherName={otherName}
            mine={mine}
            onClick={onQuoteClick ? () => onQuoteClick(message.reply_to_message_id) : undefined}
          />
        )}
        {card && <ListingCardMessage card={card} />}
        {files.length > 0 && (
          <MessageAttachments files={files} mine={mine} progress={sending && message.progress < 1 ? message.progress : null} />
        )}
        {message.text && <MessageText text={message.text} mine={mine} />}
      </>
    );
  }

  const menu = message.id && (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={t("messages.messageMenu")}
          className="shrink-0 self-center rounded-full p-1.5 text-gray-500 opacity-0 transition-opacity hover:bg-gray-100 hover:text-gray-900 focus-visible:opacity-100 group-hover:opacity-100 data-[state=open]:opacity-100 [@media(hover:none)]:opacity-100"
        >
          <EllipsisVertical className="h-4 w-4" aria-hidden="true" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align={mine ? "end" : "start"}
          sideOffset={4}
          className="z-50 min-w-40 rounded-lg border border-gray-200 bg-surface p-1 shadow-lg"
        >
          {onReply && canReply(message) && (
            <DropdownMenu.Item className={MENU_ITEM} onSelect={() => onReply(message)}>
              <Reply className="h-4 w-4" aria-hidden="true" />
              {t("messages.reply")}
            </DropdownMenu.Item>
          )}
          {message.text && !message.deleted && (
            <DropdownMenu.Item className={MENU_ITEM} onSelect={() => navigator.clipboard?.writeText(message.text).catch(() => {})}>
              <Copy className="h-4 w-4" aria-hidden="true" />
              {t("messages.copy")}
            </DropdownMenu.Item>
          )}
          {onEdit && canEdit(message) && (
            <DropdownMenu.Item className={MENU_ITEM} onSelect={() => onEdit(message)}>
              <Pencil className="h-4 w-4" aria-hidden="true" />
              {t("messages.edit")}
            </DropdownMenu.Item>
          )}
          {onReport && canReportMessage(message, myId) && (
            <DropdownMenu.Item className={MENU_ITEM} onSelect={() => onReport(message)}>
              <Flag className="h-4 w-4" aria-hidden="true" />
              {t("moderation.reportMessage")}
            </DropdownMenu.Item>
          )}
          <DropdownMenu.Item
            className={`${MENU_ITEM} text-red-700 data-[highlighted]:bg-red-50 data-[highlighted]:text-red-700`}
            onSelect={() => onDelete(message)}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            {t("messages.delete")}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );

  const state = mine && !message.deleted && (
    <span className="inline-flex items-center gap-1">
      {sending && <Clock className="h-3.5 w-3.5" aria-label={t("messages.sending")} />}
      {message.status !== "sending" && !failed && message.id && (read ? (
        <CheckCheck className="h-4 w-4" aria-label={t("messages.read")} />
      ) : (
        <Check className="h-4 w-4" aria-label={t("messages.sent")} />
      ))}
    </span>
  );

  return (
    <div
      id={message.id ? `message-${message.id}` : undefined}
      className={`group flex items-center gap-1 px-3 py-0.5 ${mine ? "flex-row-reverse" : ""}`}
    >
      <div className={`flex min-w-0 max-w-[80%] flex-col md:max-w-[65%] ${mine ? "items-end" : "items-start"}`}>
        <div
          className={`min-w-0 max-w-full space-y-1.5 rounded-2xl px-3 py-2 transition-shadow duration-500 ${
            mine ? "rounded-br-md bg-brand-600 text-white" : "rounded-bl-md bg-gray-100 text-gray-900"
          } ${failed ? "opacity-70" : ""} ${highlighted ? "ring-4 ring-amber-400" : ""}`}
        >
          {body}
          {(message.edited || state) && !message.deleted && (
            <p className={`flex items-center justify-end gap-2 text-xs ${mine ? "text-white/80" : "text-gray-500"}`}>
              {message.edited && <span>{t("messages.edited")}</span>}
              {state}
            </p>
          )}
        </div>
        {failed && (
          <p role="alert" className="mt-1 flex items-center gap-2 text-xs text-red-700">
            <CircleAlert className="h-3.5 w-3.5" aria-hidden="true" />
            {/* USER_UNAVAILABLE (FE-5.4): blocked either way or suspended — one generic text, never "blocked" */}
            {t(message.failure === "USER_UNAVAILABLE" ? "messages.userUnavailable" : "messages.notSent")}
            <button type="button" onClick={() => onRetry(message.localId)} className="font-semibold underline">
              {t("messages.retrySend")}
            </button>
            <button type="button" onClick={() => onDiscard(message.localId)} className="font-semibold underline">
              {t("messages.discard")}
            </button>
          </p>
        )}
      </div>
      {menu}
    </div>
  );
}

const MENU_ITEM =
  "flex cursor-pointer select-none items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-gray-800 outline-none data-[highlighted]:bg-green-50 data-[highlighted]:text-green-800";
