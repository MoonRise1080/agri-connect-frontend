import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Pencil, SendHorizontal, X } from "lucide-react";
import { getErrorMessage } from "@/lib/apiClient";
import { useI18n } from "@/i18n/languageContext";
import { MAX_TEXT_LENGTH } from "@/constants/messaging";
import { errorCode } from "../api";
import useDraft from "../hooks/useDraft";
import useTouchScreen from "../hooks/useTouchScreen";
import AttachmentMenu from "./AttachmentMenu";
import AttachmentPreview from "./AttachmentPreview";
import EmojiPicker from "./EmojiPicker";
import ReplyQuote from "./ReplyQuote";

const COUNT_FROM = MAX_TEXT_LENGTH - 500; // show the character count near the limit

const REFUSALS = {
  TOO_LONG: "messages.tooLong",
  TOO_MANY_FILES: "messages.fileCountProblem",
  EDIT_WINDOW_PASSED: "messages.editTooLate",
  NOT_EDITABLE: "messages.editNotAllowed",
};

/** The largest the text box may grow: ¾ of the visible window (on phones without the keyboard). */
function maxBoxHeight() {
  return Math.round(0.75 * (window.visualViewport?.height ?? window.innerHeight));
}

/**
 * The message box at the bottom of a chat (FE-3.6.1; E9): [+] text [emoji] [send].
 * - The text box grows with the text up to ¾ of the window, then scrolls.
 * - Enter sends and Shift+Enter starts a new line; on touch screens Enter is a new line.
 * - Unsent text is a draft per chat (useDraft, FE-3.6.9). Files: `pending` (usePendingFiles), from
 *   the + menu, paste, or dropping on the chat.
 * - Reply (`replyTo`, FE-3.6.5): the quoted message above the box with ×.
 * - Edit (`editing` { message, text }): the box takes the message's text, "Editing message" with ×;
 *   no files while editing. Escape cancels a reply or an edit.
 * - Typing (FE-4.5): `onTyping` is called on non-empty text changes (throttled inside useTyping);
 *   the other person's typing animation is shown in the message thread (MessageThread), not here.
 * `thread` is useMessages' result (send / edit).
 */
export default function MessageComposer({ thread, conversationId, otherName, pending, replyTo, onCancelReply, editing, onEditingChange, onTyping }) {
  const { t } = useI18n();
  const touch = useTouchScreen();
  const draft = useDraft(conversationId);
  const box = useRef(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const text = editing ? editing.text : draft.text;
  const setText = useCallback(
    (value) => (editing ? onEditingChange({ ...editing, text: value }) : draft.setText(value)),
    [editing, onEditingChange, draft],
  );
  const tooLong = text.length > MAX_TEXT_LENGTH;
  const canSend = !saving && !tooLong && (editing ? text.trim().length > 0 : text.trim().length > 0 || pending.items.length > 0);

  // Grow with the text, up to ¾ of the window
  const resize = useCallback(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    const max = maxBoxHeight();
    el.style.height = `${Math.min(el.scrollHeight, max)}px`;
    el.style.overflowY = el.scrollHeight > max ? "auto" : "hidden";
  }, []);
  useLayoutEffect(resize, [text, resize]);
  useEffect(() => {
    const target = window.visualViewport ?? window;
    target.addEventListener("resize", resize);
    return () => target.removeEventListener("resize", resize);
  }, [resize]);

  // Starting a reply or an edit puts the cursor in the box
  useEffect(() => {
    if (replyTo || editing?.message.id) box.current?.focus();
  }, [replyTo, editing?.message.id]);

  const fail = (err, fallback) => {
    const key = REFUSALS[err?.code] ?? REFUSALS[errorCode(err)];
    setError(key ? t(key).replace("{max}", MAX_TEXT_LENGTH.toLocaleString("en")) : getErrorMessage(err, t(fallback)));
  };

  const submit = async () => {
    if (!canSend) return;
    setError("");
    if (editing) {
      if (text === editing.message.text) {
        onEditingChange(null);
        return;
      }
      setSaving(true);
      try {
        await thread.edit(editing.message.id, text);
        onEditingChange(null);
      } catch (err) {
        fail(err, "messages.editFailed");
      } finally {
        setSaving(false);
      }
      return;
    }
    try {
      thread.send({ text, files: pending.forSending(), replyTo: replyTo?.id ?? null });
    } catch (err) {
      fail(err, "messages.sendFailed");
      return;
    }
    draft.clear();
    pending.clear();
    onCancelReply();
  };

  const onKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey && !touch && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    } else if (event.key === "Escape" && (editing || replyTo)) {
      event.preventDefault();
      if (editing) onEditingChange(null);
      else onCancelReply();
    }
  };

  const onPaste = (event) => {
    const files = event.clipboardData?.files;
    if (files?.length && !editing) {
      event.preventDefault();
      pending.add(files);
    }
  };

  const insert = (emoji) => {
    const el = box.current;
    const start = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? text.length;
    setText(text.slice(0, start) + emoji + text.slice(end));
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      el.setSelectionRange(start + emoji.length, start + emoji.length);
    });
  };

  return (
    <div className="border-t border-gray-200 bg-surface px-2 pb-2 pt-2">
      {editing ? (
        <div className="mb-2 flex items-center gap-2 px-1">
          <Pencil className="h-4 w-4 shrink-0 text-green-700" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-green-700">{t("messages.editing")}</p>
            <p className="truncate text-sm text-gray-600">{editing.message.text}</p>
          </div>
          <button type="button" onClick={() => onEditingChange(null)} aria-label={t("messages.cancelEdit")} className="rounded-full p-1.5 text-gray-500 hover:bg-gray-100">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : (
        replyTo && (
          <div className="mb-2 flex items-center gap-2 px-1">
            <div className="min-w-0 flex-1">
              <p className="mb-0.5 text-xs font-semibold text-green-700">{t("messages.replyingTo")}</p>
              <ReplyQuote message={replyTo} otherName={otherName} />
            </div>
            <button type="button" onClick={onCancelReply} aria-label={t("messages.cancelReply")} className="rounded-full p-1.5 text-gray-500 hover:bg-gray-100">
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )
      )}

      {!editing && <AttachmentPreview pending={pending} />}

      {error && (
        <p role="alert" className="mb-2 px-1 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="flex items-end gap-1">
        <AttachmentMenu onFiles={pending.add} disabled={Boolean(editing)} />
        <div className="min-w-0 flex-1">
          <textarea
            ref={box}
            rows={1}
            value={text}
            readOnly={!editing && !draft.ready}
            onChange={(event) => {
              const value = event.target.value;
              setText(value);
              if (error) setError("");
              // Typing indicator (FE-4.5): a no-op without Pusher; throttled inside useTyping.
              if (value.trim()) onTyping?.();
            }}
            onKeyDown={onKeyDown}
            onPaste={onPaste}
            placeholder={t("messages.typeMessage")}
            aria-label={t("messages.typeMessage")}
            aria-invalid={tooLong}
            className="scrollbar-themed block w-full resize-none rounded-2xl border border-gray-300 bg-page px-4 py-2.5 text-gray-900 placeholder:text-gray-500 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/20"
          />
          {text.length > COUNT_FROM && (
            <p className={`px-3 pt-1 text-right text-xs ${tooLong ? "font-semibold text-red-700" : "text-gray-500"}`}>
              {text.length.toLocaleString("en")} / {MAX_TEXT_LENGTH.toLocaleString("en")}
            </p>
          )}
        </div>
        <EmojiPicker onPick={insert} />
        <button
          type="button"
          onClick={submit}
          disabled={!canSend}
          aria-label={t(editing ? "messages.saveEdit" : "messages.send")}
          className="shrink-0 rounded-full bg-green-600 p-2.5 text-white transition-colors hover:bg-brand-700 disabled:bg-gray-300 disabled:text-gray-500"
        >
          <SendHorizontal className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
