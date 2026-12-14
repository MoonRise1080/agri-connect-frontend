import { useI18n } from "@/i18n/languageContext";
import { formatChatDay, formatTime } from "@/lib/format";

/**
 * A line in the middle of the chat (FE-3.5.3): the date and time at each day change (MQ5), or only
 * the time after more than 15 minutes without messages (E5).
 */
export default function TimeSeparator({ at, withDay = false }) {
  const { lang } = useI18n();
  const time = formatTime(at, lang);
  return (
    <div className="flex justify-center py-2" role="separator" aria-label={withDay ? `${formatChatDay(at, lang)}, ${time}` : time}>
      <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
        {withDay ? `${formatChatDay(at, lang)} · ${time}` : time}
      </span>
    </div>
  );
}
