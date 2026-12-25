import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Ban, Loader2, MessageCircleOff, Paperclip } from "lucide-react";
import { getErrorMessage } from "@/lib/apiClient";
import { useI18n } from "@/i18n/languageContext";
import { errorCode } from "../api";
import { useEchoConnected } from "../hooks/useEcho";
import useMessages from "../hooks/useMessages";
import usePendingFiles from "../hooks/usePendingFiles";
import useTyping from "../hooks/useTyping";
import { useMessagingKeys } from "../messagingKeysContext";
import BlockUserDialog from "@/features/moderation/components/BlockUserDialog";
import AttachmentsProvider from "./AttachmentsProvider";
import ConversationHeader from "./ConversationHeader";
import DeleteChatDialog from "./DeleteChatDialog";
import MessageComposer from "./MessageComposer";
import MessageThread from "./MessageThread";

/**
 * The open chat on the Messages page (FE-3.5, FE-3.6): header, thread, composer. Files can be
 * dropped anywhere on it; attachments are opened through AttachmentsProvider (released on close).
 * Loads the chat itself (useMessages), so it works for chats that aren't in the list shown.
 * `jumpTo`: a message id from search (`?message=`); the page remounts this pane when it changes.
 * Blocking (FE-5.4; BL1): the header menu blocks (after a confirmation) or unblocks; both refresh
 * the chat and the contact list. While I have blocked the other person (`other_user.blocked_by_me`)
 * a "You blocked this user" banner with an Unblock button replaces the composer and the history
 * stays readable. If they blocked me, the server's refusal shows as the generic message error in
 * the failed bubble (never "blocked").
 * `fallback`: the chat from the contact list, for the header while loading.
 * `onListChanged()`: asks the contact list to refresh (after reading, new messages, pin / mute /
 * archive / delete), so it doesn't wait for its 30-second poll. While Pusher is connected it is
 * left to the `ConversationUpdated` events (FQ9-b, FE-6.2.2); offline/fallback keeps calling it.
 * Blocking has no Pusher event, so the list is refreshed right away.
 */
export default function ChatPane({
  conversationId,
  jumpTo = null,
  fallback = null,
  onListChanged,
}) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { identity } = useMessagingKeys();
  const live = useEchoConnected(Boolean(identity));
  const thread = useMessages(conversationId, { around: jumpTo });
  const { status, conversation } = thread;
  const blockedByMe = Boolean(conversation?.other_user?.blocked_by_me);
  // Typing indicator (FE-4.5): Pusher client events on this chat's private channel. When the
  // other person's newest message arrives, the bubble gives way to the message at once.
  const lastOtherMessageId = thread.messages.reduce(
    (max, m) => (m.id && m.sender_id != null && m.sender_id !== identity?.userId ? Math.max(max, m.id) : max),
    0,
  );
  const typing = useTyping(conversationId, identity?.userId, status === "ready" && !blockedByMe, lastOtherMessageId);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [blockOpen, setBlockOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [replyTo, setReplyTo] = useState(null);
  const [editing, setEditing] = useState(null); // { message, text }
  const [dragging, setDragging] = useState(false);
  const pending = usePendingFiles();
  const noticeTimer = useRef(null);
  useEffect(() => () => clearTimeout(noticeTimer.current), []);

  const otherName = (conversation ?? fallback)?.other_user?.name ?? "";

  // Reading the chat or a new message changes the list's unread count and last line
  const lastRead = conversation?.last_read_message_id ?? null;
  const newest = thread.messages.reduce(
    (max, m) => Math.max(max, m.id ?? 0),
    0,
  );
  const listChanged = useRef(onListChanged);
  useEffect(() => {
    listChanged.current = onListChanged;
  });
  const liveRef = useRef(live);
  useEffect(() => {
    liveRef.current = live;
  }, [live]);
  useEffect(() => {
    if (status === "ready" && !liveRef.current) listChanged.current?.();
  }, [status, lastRead, newest]);

  const change = async (changes) => {
    setBusy(true);
    clearTimeout(noticeTimer.current);
    setNotice("");
    try {
      await thread.setState(changes);
      if (!liveRef.current) onListChanged?.();
    } catch (error) {
      setNotice(
        errorCode(error) === "PIN_LIMIT"
          ? t("messages.pinLimit")
          : getErrorMessage(error, t("messages.actionFailed")),
      );
      noticeTimer.current = setTimeout(() => setNotice(""), 5000);
    } finally {
      setBusy(false);
    }
  };

  const deleteChat = async () => {
    await thread.deleteChat();
    if (!liveRef.current) onListChanged?.();
    navigate("/messages", { replace: true });
  };

  // Blocking asks first (BlockUserDialog shows the error and stays open if this fails)
  const handleBlock = async () => {
    await thread.block();
    setReplyTo(null);
    setEditing(null);
    onListChanged?.(); // blocking has no Pusher event, so refresh the inbox copy right away
  };

  const handleUnblock = async () => {
    setBusy(true);
    clearTimeout(noticeTimer.current);
    setNotice("");
    try {
      await thread.unblock();
      onListChanged?.();
    } catch (error) {
      setNotice(getErrorMessage(error, t("messages.actionFailed")));
      noticeTimer.current = setTimeout(() => setNotice(""), 5000);
    } finally {
      setBusy(false);
    }
  };

  // Back to the newest messages after a jump: without `?message=` the page opens the chat fresh
  const showLatest = () => {
    if (jumpTo) navigate(`/messages/${conversationId}`, { replace: true });
    else thread.reload();
  };

  const startReply = (message) => {
    setEditing(null);
    setReplyTo(message);
  };
  const startEdit = (message) => {
    setReplyTo(null);
    setEditing({ message, text: message.text ?? "" });
  };

  // Dropping files on the chat adds them to the next message (not while editing or blocked)
  const canDrop = status === "ready" && !editing && !blockedByMe;
  const hasFiles = (event) =>
    [...(event.dataTransfer?.types ?? [])].includes("Files");
  const dropHandlers = canDrop
    ? {
        onDragOver: (event) => {
          if (!hasFiles(event)) return;
          event.preventDefault();
          if (!dragging) setDragging(true);
        },
        onDragLeave: (event) => {
          if (!event.currentTarget.contains(event.relatedTarget))
            setDragging(false);
        },
        onDrop: (event) => {
          if (!hasFiles(event)) return;
          event.preventDefault();
          setDragging(false);
          pending.add(event.dataTransfer.files);
        },
      }
    : {};

  let body;
  if (status === "ready") {
    body = (
      <>
        <MessageThread
          thread={thread}
          otherName={otherName}
          myId={identity?.userId}
          initialTarget={jumpTo}
          onLatest={showLatest}
          onReply={startReply}
          onEdit={startEdit}
          typing={typing.typing}
        />
        {blockedByMe ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 bg-gray-50 px-4 py-3">
            <p className="flex items-center gap-2 text-sm font-medium text-gray-700">
              <Ban className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
              {t("messages.blockedBanner")}
            </p>
            <button
              type="button"
              onClick={handleUnblock}
              disabled={busy}
              className="rounded-md bg-green-600 px-3 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-60"
            >
              {t("messages.unblock")}
            </button>
          </div>
        ) : (
          <MessageComposer
            thread={thread}
            conversationId={conversationId}
            otherName={otherName}
            pending={pending}
            replyTo={replyTo}
            onCancelReply={() => setReplyTo(null)}
            editing={editing}
            onEditingChange={setEditing}
            onTyping={typing.notifyTyping}
          />
        )}
      </>
    );
  } else if (status === "error") {
    body = (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-sm text-gray-600">{t("messages.chatLoadError")}</p>
        <button
          type="button"
          onClick={thread.reload}
          className="rounded-md bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          {t("messages.retry")}
        </button>
      </div>
    );
  } else if (status === "not-found") {
    body = (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center text-gray-600">
        <MessageCircleOff
          className="h-10 w-10 text-gray-300"
          aria-hidden="true"
        />
        <p className="text-sm">{t("messages.chatNotFound")}</p>
        <Link
          to="/messages"
          className="text-sm font-semibold text-green-700 hover:underline"
        >
          {t("messages.back")}
        </Link>
      </div>
    );
  } else {
    body = (
      <div
        className="flex flex-1 items-center justify-center text-gray-500"
        role="status"
      >
        <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
        <span className="sr-only">{t("messages.loading")}</span>
      </div>
    );
  }

  return (
    <AttachmentsProvider>
      <div className="relative flex h-full min-h-0 flex-col" {...dropHandlers}>
        <ConversationHeader
          conversation={status === "ready" ? conversation : null}
          fallback={status === "not-found" ? null : fallback}
          onChange={change}
          onDelete={() => setDeleteOpen(true)}
          onBlock={() => setBlockOpen(true)}
          onUnblock={handleUnblock}
          busy={busy}
          typing={typing.typing}
        />
        {notice && (
          <p
            role="alert"
            className="border-b border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700"
          >
            {notice}
          </p>
        )}
        {body}
        <DeleteChatDialog
          open={deleteOpen}
          otherName={otherName}
          onDelete={deleteChat}
          onClose={() => setDeleteOpen(false)}
        />
        <BlockUserDialog
          open={blockOpen}
          otherName={otherName}
          onBlock={handleBlock}
          onClose={() => setBlockOpen(false)}
        />
        {dragging && (
          <div className="pointer-events-none absolute inset-2 z-10 flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-green-600 bg-surface/90 text-green-700">
            <Paperclip className="h-8 w-8" aria-hidden="true" />
            <p className="font-semibold">{t("messages.dropFiles")}</p>
          </div>
        )}
      </div>
    </AttachmentsProvider>
  );
}
