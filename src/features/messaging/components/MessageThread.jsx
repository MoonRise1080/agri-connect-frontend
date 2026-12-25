import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, LockKeyhole } from "lucide-react";
import { useI18n } from "@/i18n/languageContext";
import ReportDialog from "@/features/moderation/components/ReportDialog";
import { rowKey, threadRows } from "../threadLayout";
import DeleteMessageDialog from "./DeleteMessageDialog";
import MessageBubble from "./MessageBubble";
import ThreadLoadingDots from "./ThreadLoadingDots";
import TimeSeparator from "./TimeSeparator";
import TypingBubble from "./TypingBubble";

const NEAR_EDGE = 300; // px from the top / bottom that loads the next page
const AT_BOTTOM = 80; // px: counts as "at the newest messages"
const HIGHLIGHT_MS = 2000;

/** Where the first message sits in the visible part of the thread (px from its top), or null. */
function anchorOffset(el, message) {
  const node = message?.id ? el.querySelector(`#message-${message.id}`) : null;
  return node ? node.getBoundingClientRect().top - el.getBoundingClientRect().top : null;
}

/**
 * The messages of the open chat (FE-3.5.2; plan §3.2), newest at the bottom.
 * - Scrolling near the top loads older messages 10 at a time (decision SP7) and keeps the view
 *   exactly where it was: the message that was first stays at the same place on screen. The
 *   loading row has a fixed height and shows a varied 3-dot loader (`ThreadLoadingDots`).
 * - New messages scroll into view only when you're already at the bottom (or sent them yourself).
 * - `initialTarget` (a message id from search, loaded around by useMessages) is scrolled to and
 *   highlighted briefly; so is a quoted message when its quote is clicked (loaded first if needed).
 * - After a jump the newest messages may not be loaded: scrolling down loads them, and the
 *   "latest" button calls `onLatest()` to load the newest page.
 * - `typing` (FE-4.5): while the other person is typing, `TypingBubble` sits after the last
 *   message as a normal incoming text bubble with animated dots; it follows the view if you are
 *   at the bottom and disappears as soon as the message arrives.
 * `thread` is useMessages' result (status "ready"). Marking read is done by useMessages.
 */
export default function MessageThread({ thread, otherName, myId, initialTarget = null, onLatest, onReply, onEdit, typing = false }) {
  const { t } = useI18n();
  const { messages, conversation, hasMoreBefore, hasMoreAfter, loadingOlder, loadingNewer, loadOlder, loadNewer } = thread;
  const scroller = useRef(null);
  const view = useRef(null); // { first, last, anchor, atBottom } after the last render or scroll
  const target = useRef(initialTarget); // message to scroll to once it's loaded
  const timer = useRef(null);
  const [highlight, setHighlight] = useState(null);
  const [farFromBottom, setFarFromBottom] = useState(false);
  const [notice, setNotice] = useState("");
  const [deleting, setDeleting] = useState(null);
  const [reporting, setReporting] = useState(null); // the message being reported (FE-5.2)

  const rows = useMemo(() => threadRows(messages), [messages]);
  const byId = useMemo(() => new Map(messages.filter((m) => m.id).map((m) => [m.id, m])), [messages]);
  const otherRead = conversation?.other_last_read_message_id ?? 0;

  const flash = useCallback((id) => {
    clearTimeout(timer.current);
    setHighlight(id);
    timer.current = setTimeout(() => setHighlight(null), HIGHLIGHT_MS);
  }, []);
  const noticeTimer = useRef(null);
  const showNotice = (text) => {
    clearTimeout(noticeTimer.current);
    setNotice(text);
    noticeTimer.current = setTimeout(() => setNotice(""), 4000);
  };
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      clearTimeout(noticeTimer.current);
    },
    [],
  );

  const scrollToMessage = useCallback(
    (id) => {
      const node = scroller.current?.querySelector(`#message-${id}`);
      if (!node) return false;
      node.scrollIntoView({ block: "center" });
      flash(id);
      return true;
    },
    [flash],
  );

  // Keep the view steady while messages come and go (runs before the browser paints)
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const first = messages[0] ? rowKey(messages[0]) : null;
    const lastMessage = messages[messages.length - 1];
    // The newest message and the last row on screen are tracked apart: while the typing bubble is
    // showing, a received message still has to scroll into view (the bubble hides a frame later).
    const last = lastMessage ? rowKey(lastMessage) : null;
    const tail = typing ? "typing" : last;
    const before = view.current;

    if (target.current && byId.has(target.current)) {
      const id = target.current;
      target.current = null;
      scrollToMessage(id);
    } else if (!before) {
      el.scrollTop = el.scrollHeight; // first view: the newest messages
    } else if (before.first !== first && before.anchor !== null && messages.some((m) => rowKey(m) === before.first)) {
      // Older ones added above: put the message that was first back where it was on screen
      const now = anchorOffset(el, messages.find((m) => rowKey(m) === before.first));
      if (now !== null) el.scrollTop += now - before.anchor;
    } else if (
      (before.last !== last && (before.atBottom || (lastMessage?.is_mine && !lastMessage.id))) ||
      (before.tail !== tail && before.atBottom)
    ) {
      el.scrollTop = el.scrollHeight; // a new message (or the typing bubble), and you were at the bottom (or sent it)
    }
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    view.current = { first, last, tail, anchor: anchorOffset(el, messages[0]), atBottom: distance < AT_BOTTOM };
  }, [messages, byId, scrollToMessage, typing]);

  // Too few messages to scroll: load older ones until the chat is full or there are no more
  useEffect(() => {
    const el = scroller.current;
    if (el && hasMoreBefore && !loadingOlder && el.scrollHeight <= el.clientHeight) loadOlder();
  }, [messages, hasMoreBefore, loadingOlder, loadOlder]);

  const onScroll = () => {
    const el = scroller.current;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    view.current = { ...view.current, anchor: anchorOffset(el, messages[0]), atBottom: distance < AT_BOTTOM };
    const far = distance > NEAR_EDGE;
    if (far !== farFromBottom) setFarFromBottom(far);
    if (el.scrollTop < NEAR_EDGE && hasMoreBefore && !loadingOlder) loadOlder();
    if (distance < NEAR_EDGE && hasMoreAfter && !loadingNewer) loadNewer();
  };

  const goToMessage = async (id) => {
    if (scrollToMessage(id)) return;
    target.current = id;
    const found = await thread.jumpTo(id);
    if (!found) {
      target.current = null;
      showNotice(t("messages.replyMissing"));
    }
  };

  const toLatest = () => {
    if (hasMoreAfter) {
      onLatest();
      return;
    }
    const el = scroller.current;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  };

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={scroller}
        onScroll={onScroll}
        className="scrollbar-themed min-h-0 flex-1 overflow-y-auto overscroll-contain py-3"
        role="log"
        aria-label={t("messages.threadLabel").replace("{name}", otherName)}
        aria-busy={loadingOlder || loadingNewer}
      >
        {hasMoreBefore ? (
          // Fixed height, so the loader appearing doesn't move the messages
          <div className="flex h-9 items-center justify-center" aria-hidden={!loadingOlder}>
            {loadingOlder && <ThreadLoadingDots label={t("messages.loadingOlder")} />}
          </div>
        ) : (
          <p className="mx-auto mb-3 flex w-fit max-w-[90%] items-center gap-1.5 rounded-lg bg-gray-100 px-3 py-1.5 text-center text-xs text-gray-600">
            <LockKeyhole className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {t("messages.encryptedNote")}
          </p>
        )}

        {rows.map((row) =>
          row.kind === "message" ? (
            <MessageBubble
              key={row.key}
              message={row.message}
              otherName={otherName}
              myId={myId}
              quoted={row.message.reply_to_message_id ? byId.get(row.message.reply_to_message_id) : undefined}
              read={Boolean(row.message.id) && row.message.id <= otherRead}
              highlighted={highlight !== null && row.message.id === highlight}
              onQuoteClick={goToMessage}
              onReply={onReply}
              onEdit={onEdit}
              onDelete={setDeleting}
              onReport={setReporting}
              onRetry={thread.retry}
              onDiscard={thread.discard}
            />
          ) : (
            <TimeSeparator key={row.key} at={row.at} withDay={row.kind === "day"} />
          ),
        )}

        {typing && <TypingBubble label={t("messages.typing")} />}

        {hasMoreAfter && (
          <div className="flex h-9 items-center justify-center" aria-hidden={!loadingNewer}>
            {loadingNewer && <ThreadLoadingDots label={t("messages.loadingNewer")} />}
          </div>
        )}
      </div>

      {notice && (
        <p role="status" className="absolute left-1/2 top-3 -translate-x-1/2 rounded-full bg-ink px-4 py-1.5 text-sm text-white shadow">
          {notice}
        </p>
      )}

      {(farFromBottom || hasMoreAfter) && (
        <button
          type="button"
          onClick={toLatest}
          aria-label={t("messages.toLatest")}
          className="absolute bottom-4 right-4 rounded-full border border-gray-200 bg-surface p-2.5 text-gray-700 shadow-md hover:bg-gray-50"
        >
          <ArrowDown className="h-5 w-5" aria-hidden="true" />
        </button>
      )}

      <DeleteMessageDialog
        message={deleting}
        onDelete={(scope) => thread.remove(deleting.id, scope)}
        onClose={() => setDeleting(null)}
      />
      <ReportDialog
        open={Boolean(reporting)}
        reportableType="message"
        reportableId={reporting?.id}
        messageText={reporting?.text ?? ""}
        privacyNote={t("moderation.messagePrivacyNote")}
        onClose={() => setReporting(null)}
      />
    </div>
  );
}
