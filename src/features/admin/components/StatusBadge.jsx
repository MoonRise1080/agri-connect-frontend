import { REPORT_STATUS_LABELS } from "@/constants/admin";
import { useI18n } from "@/i18n/languageContext";

// Existing token tints only; the .dark overrides make the backgrounds dark and the text light.
const TONES = {
  pending_ai: "bg-harvest-100 text-harvest-700",
  ai_reviewed: "bg-sky-100 text-sky-700",
  ai_failed: "bg-red-50 text-red-700",
  resolved: "bg-green-50 text-green-800",
};
const FALLBACK = "bg-gray-100 text-gray-700";

/** Report status badge (FE-9.2; reused by the reports queue/detail later). */
export default function StatusBadge({ status }) {
  const { t } = useI18n();
  const known = typeof status === "string" && Object.hasOwn(REPORT_STATUS_LABELS, status);
  const tone = typeof status === "string" && Object.hasOwn(TONES, status) ? TONES[status] : FALLBACK;

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone}`}
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" aria-hidden="true" />
      {known ? t(REPORT_STATUS_LABELS[status]) : (status ?? "—")}
    </span>
  );
}
