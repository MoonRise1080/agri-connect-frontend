import { useI18n } from "@/i18n/languageContext";
import { previewOf } from "../preview";

/**
 * The message being replied to, at the top of a bubble (FE-3.5.4) and above the composer (FE-3.6.5).
 * `message` is the quoted message, or null when it isn't loaded in the thread (then "Original
 * message"). Clicking it jumps to the quoted message (`onClick`).
 */
export default function ReplyQuote({ message, otherName, mine = false, onClick }) {
  const { t } = useI18n();
  const who = message ? (message.is_mine ? t("messages.youName") : otherName) : null;
  const text = message ? previewOf(message, otherName, t).text : t("messages.replyOriginal");

  const content = (
    <>
      {who && <span className="block text-xs font-semibold">{who}</span>}
      <span className="block truncate text-sm">{text}</span>
    </>
  );
  const box = `block w-full min-w-0 rounded-md border-l-4 px-2 py-1 text-left ${
    mine ? "border-white/70 bg-white/15 text-white" : "border-green-600 bg-surface text-gray-700"
  }`;
  if (!onClick) return <div className={box}>{content}</div>;
  return (
    <button type="button" onClick={onClick} className={`${box} hover:opacity-90`} aria-label={t("messages.replyJump")}>
      {content}
    </button>
  );
}
