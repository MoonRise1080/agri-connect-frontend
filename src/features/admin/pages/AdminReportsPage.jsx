import { useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlertTriangle, X } from "lucide-react";
import {
  AI_VERDICTS,
  AI_VERDICT_LABELS,
  REPORT_STATUS_LABELS,
  REPORT_STATUSES,
} from "@/constants/admin";
import { REPORT_TARGETS } from "@/constants/moderation";
import { useI18n } from "@/i18n/languageContext";
import { getErrorMessage } from "@/lib/apiClient";
import { formatShortDate, formatTime } from "@/lib/format";
import { fillTemplate, formatConfidence, formatCount } from "../format";
import useAdminReports from "../hooks/useAdminReports";
import {
  reportDecisionLabel,
  reportReasonLabel,
  reportSeverityLabel,
  reportTargetLabel,
  reportVerdictLabel,
} from "../labels";
import {
  ADMIN_CARD,
  ADMIN_FOCUS_RING,
  ADMIN_HELPER_TEXT,
} from "../ui";
import AdminEmptyState from "../components/AdminEmptyState";
import AdminPageHeader from "../components/AdminPageHeader";
import AdminPagination from "../components/AdminPagination";
import AdminPanel from "../components/AdminPanel";
import AdminSelect from "../components/AdminSelect";
import ReportsSkeleton from "../components/ReportsSkeleton";
import StatusBadge from "../components/StatusBadge";

// URL query keys mirror the backend GET /api/admin/reports params.
const FILTER_KEYS = { status: REPORT_STATUSES, type: REPORT_TARGETS, verdict: AI_VERDICTS };

const VERDICT_TONES = {
  violation: "bg-red-50 text-red-700",
  unclear: "bg-harvest-100 text-harvest-700",
  no_violation: "bg-green-50 text-green-800",
};
const VERDICT_FALLBACK = "bg-gray-100 text-gray-700";

// Desktop row columns: Report, Reported user / reporter, Reason, Status / decision,
// AI review, Related reports, Received.
const ROW_COLUMNS_XL =
  "xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1.25fr)_minmax(0,1fr)_minmax(0,1.05fr)_minmax(0,1.35fr)_minmax(0,0.6fr)_minmax(0,1.05fr)]";
const ROW_GRID = `grid grid-cols-1 gap-x-4 gap-y-2.5 sm:grid-cols-2 lg:grid-cols-4 ${ROW_COLUMNS_XL} xl:items-center`;
const ROW_LINK = `${ROW_GRID} px-5 py-4 tabular-nums transition-colors hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-green-600/50 sm:px-6`;
const RETRY_BUTTON = `inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-ink px-4 text-sm font-semibold text-white transition-colors hover:bg-ink-hover ${ADMIN_FOCUS_RING}`;

/** Read the queue filters from the URL query, ignoring unknown enum values and bad pages. */
function readFilters(searchParams) {
  const pick = (key) => {
    const value = searchParams.get(key);
    return value && FILTER_KEYS[key].includes(value) ? value : "";
  };
  const rawPage = searchParams.get("page") ?? "";
  const pageNumber = /^\d+$/.test(rawPage) ? Number(rawPage) : 1;
  const page = Number.isSafeInteger(pageNumber) && pageNumber >= 1 ? pageNumber : 1;

  return {
    status: pick("status"),
    type: pick("type"),
    verdict: pick("verdict"),
    page,
  };
}

/** Build the canonical URL query for the filters (page 1 is left out; empty filters dropped). */
function buildSearchParams({ status, type, verdict, page }) {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (type) params.set("type", type);
  if (verdict) params.set("verdict", verdict);
  if (page > 1) params.set("page", String(page));
  return params;
}

function Cell({ label, children }) {
  return (
    <div className="min-w-0">
      {label && (
        <span className={`mb-0.5 block xl:hidden ${ADMIN_HELPER_TEXT}`}>{label}</span>
      )}
      {children}
    </div>
  );
}

/** One clickable queue row: every field is plain text (never HTML); the whole row is a link. */
function ReportRow({ report }) {
  const { t } = useI18n();
  const verdict = reportVerdictLabel(report.ai_verdict, t);
  const severity = reportSeverityLabel(report.ai_severity, t);
  const confidence = formatConfidence(report.ai_confidence);
  const decision = reportDecisionLabel(report.decision, t);
  const dateLabel = formatShortDate(report.created_at);
  const timeLabel = formatTime(report.created_at);

  return (
    <li>
      <Link to={`/admin/reports/${report.id}`} className={ROW_LINK}>
        <div className="min-w-0">
          <span className="block break-words text-sm font-semibold text-gray-900">
            {reportTargetLabel(report.reportable_type, t)} #{report.reportable_id}
          </span>
          <span className={`mt-0.5 block ${ADMIN_HELPER_TEXT}`}>
            {fillTemplate(t("admin.reports.reportId"), { id: report.id })}
          </span>
        </div>

        <Cell label={t("admin.reports.colPeople")}>
          <span className="block truncate text-sm font-medium text-gray-900">
            {fillTemplate(t("admin.reports.reportedUser"), { id: report.reported_user_id })}
          </span>
          <span className={`mt-0.5 block truncate ${ADMIN_HELPER_TEXT}`}>
            {fillTemplate(t("admin.reports.reporter"), { id: report.reporter_id })}
          </span>
        </Cell>

        <Cell label={t("admin.reports.colReason")}>
          <span className="block text-sm text-gray-900">
            {reportReasonLabel(report.reason, t)}
          </span>
        </Cell>

        <Cell label={t("admin.reports.colStatus")}>
          <StatusBadge status={report.status} />
          <span className={`mt-1 block truncate ${ADMIN_HELPER_TEXT}`}>{decision || "—"}</span>
        </Cell>

        <Cell label={t("admin.reports.colAi")}>
          {verdict ? (
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span
                className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  Object.hasOwn(VERDICT_TONES, report.ai_verdict)
                    ? VERDICT_TONES[report.ai_verdict]
                    : VERDICT_FALLBACK
                }`}
              >
                {verdict}
              </span>
              {severity && <span className={ADMIN_HELPER_TEXT}>{severity}</span>}
              {confidence && <span className={ADMIN_HELPER_TEXT}>{confidence}</span>}
            </span>
          ) : (
            <span className="text-sm text-gray-600">—</span>
          )}
        </Cell>

        <Cell label={t("admin.reports.colRelated")}>
          <span className="block text-sm font-medium text-gray-900 tabular-nums">
            {formatCount(report.related_count)}
          </span>
        </Cell>

        <Cell label={t("admin.reports.colReceived")}>
          <time dateTime={report.created_at ?? undefined} className="block">
            <span className="block text-sm font-medium text-gray-900">{dateLabel ?? "—"}</span>
            {timeLabel && <span className={`block ${ADMIN_HELPER_TEXT}`}>{timeLabel}</span>}
          </time>
        </Cell>
      </Link>
    </li>
  );
}

/**
 * /admin/reports — report queue (FE-9.3, plan §3.9, decisions UI18 + UI22).
 * Reads status / type / verdict / page from the URL query (the page's single source of
 * truth), loads GET /api/admin/reports through useAdminReports and lists each report as a
 * clickable row to /admin/reports/:id. Out-of-enum URL values are ignored. A page past the
 * end of a non-empty result is clamped to the last valid page (history entry replaced).
 * Loading / clamping shows a pulse skeleton, failures an alert with retry, and an empty
 * answer the empty state.
 */
export default function AdminReportsPage() {
  const { t } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    status: filterStatus,
    type: filterType,
    verdict: filterVerdict,
    page: filterPage,
  } = readFilters(searchParams);
  const { status, data, pagination, error, retry } = useAdminReports({
    status: filterStatus,
    type: filterType,
    verdict: filterVerdict,
    page: filterPage,
  });

  const hasFilters = Boolean(filterStatus || filterType || filterVerdict);
  const rows = Array.isArray(data) ? data : [];
  const total = Number(pagination?.total ?? 0);
  const lastPage = Math.max(1, Number(pagination?.last_page ?? 1));

  // A page past the end of a non-empty result (e.g. a bookmarked page 2 after reports were
  // resolved on page 2) is clamped to the last valid page: replace the history entry and
  // refetch it; the skeleton stays up meanwhile so the filtered empty copy never flashes.
  const outOfRange = status === "success" && total > 0 && filterPage > lastPage;

  useEffect(() => {
    if (!outOfRange) return;
    setSearchParams(
      buildSearchParams({
        status: filterStatus,
        type: filterType,
        verdict: filterVerdict,
        page: lastPage,
      }),
      { replace: true }
    );
  }, [outOfRange, lastPage, filterStatus, filterType, filterVerdict, setSearchParams]);

  const meta =
    status === "success" && pagination && !outOfRange
      ? hasFilters
        ? total === 1
          ? t("admin.reports.metaFilteredOne")
          : fillTemplate(t("admin.reports.metaFiltered"), { count: formatCount(total) })
        : total === 1
          ? t("admin.reports.metaAllOne")
          : fillTemplate(t("admin.reports.metaAll"), { count: formatCount(total) })
      : undefined;

  const updateFilters = (patch) => {
    // Any filter change starts again at page 1; a page change keeps the active filters.
    setSearchParams(
      buildSearchParams({
        status: filterStatus,
        type: filterType,
        verdict: filterVerdict,
        page: 1,
        ...patch,
      })
    );
  };
  const clearFilters = () => setSearchParams(new URLSearchParams());

  const statusOptions = [
    { value: "", label: t("admin.reports.allStatuses") },
    ...REPORT_STATUSES.map((value) => ({ value, label: t(REPORT_STATUS_LABELS[value]) })),
  ];
  const typeOptions = [
    { value: "", label: t("admin.reports.allTypes") },
    ...REPORT_TARGETS.map((value) => ({ value, label: reportTargetLabel(value, t) })),
  ];
  const verdictOptions = [
    { value: "", label: t("admin.reports.allVerdicts") },
    ...AI_VERDICTS.map((value) => ({ value, label: t(AI_VERDICT_LABELS[value]) })),
  ];

  return (
    <section>
      <AdminPageHeader
        title={t("admin.reports.title")}
        description={t("admin.reports.subtitle")}
      />

      <div className="mt-6 space-y-4">
        <div className={`p-4 sm:p-5 ${ADMIN_CARD}`}>
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-[repeat(3,minmax(0,14rem))_auto] lg:items-end">
            <AdminSelect
              id="reports-filter-status"
              label={t("admin.reports.filterStatus")}
              value={filterStatus}
              onChange={(value) => updateFilters({ status: value })}
              options={statusOptions}
            />
            <AdminSelect
              id="reports-filter-type"
              label={t("admin.reports.filterType")}
              value={filterType}
              onChange={(value) => updateFilters({ type: value })}
              options={typeOptions}
            />
            <AdminSelect
              id="reports-filter-verdict"
              label={t("admin.reports.filterVerdict")}
              value={filterVerdict}
              onChange={(value) => updateFilters({ verdict: value })}
              options={verdictOptions}
            />
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className={`inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-sm font-semibold text-green-700 transition-colors hover:bg-green-50 ${ADMIN_FOCUS_RING}`}
              >
                <X className="h-4 w-4 shrink-0" aria-hidden="true" />
                {t("admin.reports.clearFilters")}
              </button>
            )}
          </div>
        </div>

        <AdminPanel title={t("admin.reports.queueTitle")} meta={meta} padded={false}>
          {(status === "loading" || outOfRange) && <ReportsSkeleton />}

          {status === "error" && (
            <div className="px-5 pb-5 sm:px-6 sm:pb-6">
              <div
                role="alert"
                className="flex flex-col items-start gap-3 rounded-xl bg-red-50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <p className="flex items-start gap-2 text-sm font-medium text-red-700">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  {getErrorMessage(error, t("admin.reports.loadError"))}
                </p>
                <button type="button" onClick={retry} className={RETRY_BUTTON}>
                  {t("admin.reports.retry")}
                </button>
              </div>
            </div>
          )}

          {status === "success" &&
            !outOfRange &&
            (rows.length === 0 ? (
              <div className="px-5 pb-5 sm:px-6 sm:pb-6">
                <AdminEmptyState>
                  {hasFilters
                    ? t("admin.reports.emptyFiltered")
                    : t("admin.reports.empty")}
                </AdminEmptyState>
              </div>
            ) : (
              <>
                <div
                  className={`hidden gap-x-4 ${ROW_COLUMNS_XL} border-t border-gray-200/70 bg-gray-50/60 px-5 py-2.5 font-semibold sm:px-6 xl:grid xl:items-center ${ADMIN_HELPER_TEXT}`}
                >
                  <span>{t("admin.reports.colReport")}</span>
                  <span>{t("admin.reports.colPeople")}</span>
                  <span>{t("admin.reports.colReason")}</span>
                  <span>{t("admin.reports.colStatus")}</span>
                  <span>{t("admin.reports.colAi")}</span>
                  <span>{t("admin.reports.colRelated")}</span>
                  <span>{t("admin.reports.colReceived")}</span>
                </div>

                <ul className="divide-y divide-gray-200/70">
                  {rows.map((report) => (
                    <ReportRow key={report.id} report={report} />
                  ))}
                </ul>

                <AdminPagination
                  page={pagination?.current_page ?? filterPage}
                  lastPage={pagination?.last_page ?? 1}
                  onChange={(page) => updateFilters({ page })}
                  className="border-t border-gray-200/70 px-5 py-4 sm:px-6"
                />
              </>
            ))}
        </AdminPanel>
      </div>
    </section>
  );
}
