import { ChevronLeft, ChevronRight } from "lucide-react";
import { useI18n } from "@/i18n/languageContext";
import { fillTemplate } from "../format";
import { ADMIN_FOCUS_RING, ADMIN_HELPER_TEXT } from "../ui";

const PAGE_BUTTON = `inline-flex h-9 shrink-0 items-center justify-center gap-1 rounded-lg border border-gray-200 bg-surface px-3 text-sm font-medium text-gray-700 transition-colors enabled:hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 ${ADMIN_FOCUS_RING}`;

/**
 * Previous / Next pagination for admin lists (FE-9.3; reused by the other admin lists).
 * Shows "Page X of Y", calls `onChange(nextPage)` and disables the buttons at the ends.
 * The page owns the URL query; this component only renders and reports clicks.
 */
export default function AdminPagination({ page, lastPage, onChange, className = "" }) {
  const { t } = useI18n();
  const current = Math.max(1, Number(page) || 1);
  const last = Math.max(1, Number(lastPage) || 1);

  return (
    <nav
      aria-label={t("admin.pagination.label")}
      className={`flex flex-wrap items-center justify-between gap-3 ${className}`}
    >
      <p className={ADMIN_HELPER_TEXT}>
        {fillTemplate(t("admin.pagination.pageOf"), { page: current, lastPage: last })}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onChange(current - 1)}
          disabled={current <= 1}
          className={PAGE_BUTTON}
        >
          <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          {t("admin.pagination.previous")}
        </button>
        <button
          type="button"
          onClick={() => onChange(current + 1)}
          disabled={current >= last}
          className={PAGE_BUTTON}
        >
          {t("admin.pagination.next")}
          <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
