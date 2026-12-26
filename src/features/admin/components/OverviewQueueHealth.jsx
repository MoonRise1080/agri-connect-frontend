import { Link } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { useI18n } from "@/i18n/languageContext";
import { formatDateTime } from "@/lib/format";
import { formatCount } from "../format";
import { ADMIN_HELPER_SIZE, PANEL_ACTION_LINK } from "../ui";
import AdminPanel from "./AdminPanel";
import StatusBadge from "./StatusBadge";

const STATUS_ORDER = ["pending_ai", "ai_reviewed", "ai_failed", "resolved"];

/**
 * Queue health block (FE-9.2, UI17): reports needing attention first (pending AI + AI failed,
 * the backend's `queue.needs_attention`), then the four report statuses, background jobs and
 * the oldest pending AI report. Green "All clear" state when nothing is waiting.
 */
export default function OverviewQueueHealth({ summary, queue }) {
  const { t } = useI18n();
  const attention = Number(queue?.needs_attention ?? 0);
  const oldest = formatDateTime(queue?.oldest_pending_ai_at);
  const reports = summary?.reports ?? {};

  return (
    <AdminPanel
      title={t("admin.overview.queueTitle")}
      meta={t("admin.overview.queueHint")}
      action={
        <Link to="/admin/reports" className={PANEL_ACTION_LINK}>
          {t("admin.overview.viewReports")}
        </Link>
      }
      className="h-full"
    >
      <div
        data-testid="queue-attention"
        className={`rounded-xl px-4 py-3 tabular-nums ${attention > 0 ? "bg-harvest-100" : "bg-green-50"}`}
      >
        {attention > 0 ? (
          <div className="flex items-baseline gap-2">
            <span className="font-display text-3xl font-bold leading-none text-harvest-700 tabular-nums">
              {formatCount(attention)}
            </span>{" "}
            <span className="text-sm font-semibold text-harvest-700">
              {t("admin.overview.needsAttention")}
            </span>
          </div>
        ) : (
          <p className="flex items-center gap-2 text-sm font-semibold text-green-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            {t("admin.overview.allClear")}
          </p>
        )}
        <p
          className={`mt-1 ${ADMIN_HELPER_SIZE} ${
            attention > 0 ? "text-harvest-700" : "text-green-800"
          }`}
        >
          {attention > 0
            ? t("admin.overview.needsAttentionHint")
            : t("admin.overview.allClearHint")}
        </p>
      </div>

      <dl className="mt-4 divide-y divide-gray-200/70 text-sm">
        {STATUS_ORDER.map((status) => (
          <div key={status} className="flex items-center justify-between gap-3 py-2">
            <dt>
              <StatusBadge status={status} />
            </dt>
            <dd className="font-semibold text-gray-900 tabular-nums">
              {formatCount(reports[status])}
            </dd>
          </div>
        ))}
        <div className="flex items-center justify-between gap-3 py-2">
          <dt className="text-gray-700">{t("admin.overview.pendingJobs")}</dt>
          <dd className="font-semibold text-gray-900 tabular-nums">
            {formatCount(queue?.jobs_pending)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3 py-2">
          <dt className="text-gray-700">{t("admin.overview.failedJobs")}</dt>
          <dd className="font-semibold text-gray-900 tabular-nums">
            {formatCount(queue?.jobs_failed)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3 py-2">
          <dt className="text-gray-700">{t("admin.overview.oldestPendingAi")}</dt>
          <dd className={`text-right font-medium text-gray-700 tabular-nums ${ADMIN_HELPER_SIZE}`}>
            {oldest ?? t("admin.overview.none")}
          </dd>
        </div>
      </dl>
    </AdminPanel>
  );
}
