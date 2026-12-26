import { Link } from "react-router-dom";
import { REPORT_REASONS } from "@/constants/moderation";
import { useI18n } from "@/i18n/languageContext";
import { formatShortDate } from "@/lib/format";
import { ADMIN_HELPER_TEXT, LIST_ROW_LINK, PANEL_ACTION_LINK } from "../ui";
import AdminEmptyState from "./AdminEmptyState";
import AdminPanel from "./AdminPanel";
import StatusBadge from "./StatusBadge";

const TARGET_KEYS = {
  message: "admin.target.message",
  produce: "admin.target.produce",
  equipment: "admin.target.equipment",
  blog: "admin.target.blog",
};

function targetLabel(report, t) {
  if (typeof report.reportable_type === "string" && Object.hasOwn(TARGET_KEYS, report.reportable_type)) {
    return t(TARGET_KEYS[report.reportable_type]);
  }
  return report.reportable_type ?? "";
}

function reasonLabel(report, t) {
  if (typeof report.reason === "string" && REPORT_REASONS.includes(report.reason)) {
    return t(`moderation.reason.${report.reason}`);
  }
  return report.reason ?? "";
}

/**
 * Latest reports panel (FE-9.2, UI17): the newest AdminReportSummaryResource rows from
 * `recent.reports`; each row links to /admin/reports/:id. The AI verdict/decision are NOT
 * shown here (the detail page has them); only target, reason, status and date.
 */
export default function OverviewRecentReports({ reports = [] }) {
  const { t } = useI18n();
  const items = Array.isArray(reports) ? reports : [];

  return (
    <AdminPanel
      title={t("admin.overview.recentReportsTitle")}
      action={
        <Link to="/admin/reports" className={PANEL_ACTION_LINK}>
          {t("admin.overview.allReports")}
        </Link>
      }
      padded={false}
      className="h-full"
    >
      {items.length === 0 ? (
        <div className="px-5 pb-5 sm:px-6 sm:pb-6">
          <AdminEmptyState>{t("admin.overview.noReports")}</AdminEmptyState>
        </div>
      ) : (
        <ul className="divide-y divide-gray-200/70 overflow-hidden rounded-b-2xl border-t border-gray-200/70">
          {items.map((report) => (
            <li key={report.id}>
              <Link to={`/admin/reports/${report.id}`} className={LIST_ROW_LINK}>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-gray-900">
                    {targetLabel(report, t)} #{report.reportable_id}
                  </span>
                  <span className={`mt-0.5 block truncate ${ADMIN_HELPER_TEXT}`}>
                    {reasonLabel(report, t)}
                  </span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <StatusBadge status={report.status} />
                  <time
                    dateTime={report.created_at ?? undefined}
                    className={ADMIN_HELPER_TEXT}
                  >
                    {formatShortDate(report.created_at) ?? "—"}
                  </time>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </AdminPanel>
  );
}
