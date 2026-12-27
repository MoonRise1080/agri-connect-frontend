import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertTriangle, Search, X } from "lucide-react";
import { ADMIN_ACTION_TYPES } from "@/constants/admin";
import { useI18n } from "@/i18n/languageContext";
import { getErrorMessage } from "@/lib/apiClient";
import { formatShortDate, formatTime } from "@/lib/format";
import { fillTemplate, formatCount } from "../format";
import useAdminActions from "../hooks/useAdminActions";
import { adminActionLabel, reportTargetLabel } from "../labels";
import {
  ADMIN_CARD,
  ADMIN_FOCUS_RING,
  ADMIN_HELPER_SIZE,
  ADMIN_HELPER_TEXT,
  ADMIN_PRIMARY_BUTTON,
  ADMIN_SECONDARY_BUTTON,
} from "../ui";
import ActivitySkeleton from "../components/ActivitySkeleton";
import AdminEmptyState from "../components/AdminEmptyState";
import AdminPageHeader from "../components/AdminPageHeader";
import AdminPagination from "../components/AdminPagination";
import AdminPanel from "../components/AdminPanel";
import AdminSelect from "../components/AdminSelect";
import AdminUserLink from "../components/AdminUserLink";

// Desktop row columns: Admin, Action, Target, Reason, When.
const ROW_COLUMNS_XL =
  "xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1.15fr)_minmax(0,1.5fr)_minmax(0,1.4fr)_minmax(0,0.95fr)]";
const ROW_GRID = `grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-3 ${ROW_COLUMNS_XL} xl:items-center`;
const INPUT_CLASS = `h-10 w-full min-w-0 rounded-lg border border-gray-200 bg-surface px-3 text-sm text-gray-900 transition-colors placeholder:text-gray-500 hover:border-gray-300 ${ADMIN_FOCUS_RING}`;
const CLEAR_BUTTON = `inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-sm font-semibold text-green-700 transition-colors hover:bg-green-50 ${ADMIN_FOCUS_RING}`;

/** Positive integer URL/draft value as a canonical string, or "" when invalid / empty. */
function normalizeId(value) {
  const text = String(value ?? "").trim();
  if (!/^\d+$/.test(text)) return "";
  const number = Number(text);
  return Number.isSafeInteger(number) && number >= 1 ? String(number) : "";
}

/** Read the audit-log filters from the URL query, ignoring invalid values and bad pages. */
function readFilters(searchParams) {
  const actionRaw = searchParams.get("action") ?? "";
  const action = ADMIN_ACTION_TYPES.includes(actionRaw) ? actionRaw : "";
  const adminId = normalizeId(searchParams.get("admin_id") ?? "");
  const rawPage = searchParams.get("page") ?? "";
  const pageNumber = /^\d+$/.test(rawPage) ? Number(rawPage) : 1;
  const page = Number.isSafeInteger(pageNumber) && pageNumber >= 1 ? pageNumber : 1;

  return { action, adminId, page };
}

/** Build the canonical URL query for the filters (page 1 is left out; empty filters dropped). */
function buildSearchParams({ action, adminId, page }) {
  const params = new URLSearchParams();
  if (action) params.set("action", action);
  if (adminId) params.set("admin_id", adminId);
  if (page > 1) params.set("page", String(page));
  return params;
}

function Cell({ label, children }) {
  return (
    <div className="min-w-0">
      {label && <span className={`mb-0.5 block xl:hidden ${ADMIN_HELPER_TEXT}`}>{label}</span>}
      {children}
    </div>
  );
}

/** One read-only audit row: admin, action label, target, reason and time (all plain text). */
function ActionRow({ entry }) {
  const { t } = useI18n();
  const dateLabel = formatShortDate(entry.created_at);
  const timeLabel = formatTime(entry.created_at);
  const actionLabel = adminActionLabel(entry.action, t);
  const targetLabel = entry.target_type
    ? `${reportTargetLabel(entry.target_type, t)} #${entry.target_id}`
    : "—";

  return (
    <li className={`${ROW_GRID} px-5 py-4 sm:px-6`}>
      <Cell label={t("admin.activity.colAdmin")}>
        <AdminUserLink user={entry.admin} />
      </Cell>

      <Cell label={t("admin.activity.colAction")}>
        <span className="block break-words text-sm font-semibold text-gray-900">
          {actionLabel || "—"}
        </span>
      </Cell>

      <Cell label={t("admin.activity.colTarget")}>
        <span className="block break-words text-sm font-semibold text-gray-900">
          {targetLabel}
        </span>
        <span className={`mt-0.5 block break-words ${ADMIN_HELPER_TEXT}`}>
          {entry.target_label || "—"}
        </span>
      </Cell>

      <Cell label={t("admin.activity.colReason")}>
        <p className="whitespace-pre-wrap break-words text-sm leading-5 text-gray-700">
          {entry.reason || "—"}
        </p>
      </Cell>

      <Cell label={t("admin.activity.colTime")}>
        <time dateTime={entry.created_at ?? undefined} className="block tabular-nums">
          <span className="block text-sm font-medium text-gray-900">{dateLabel ?? "—"}</span>
          {timeLabel && <span className={`block ${ADMIN_HELPER_TEXT}`}>{timeLabel}</span>}
        </time>
      </Cell>
    </li>
  );
}

/**
 * /admin/activity — read-only audit log of direct admin actions (FE-9.7.3, plan §3.9,
 * decisions UI21 + UI22) from GET /api/admin/actions. The URL query action / admin_id / page
 * is the single source of truth: the action select applies at once, the Admin ID applies on
 * submit (Enter or Apply filters), filter changes reset to page 1 and invalid values are
 * ignored. An out-of-range page past a non-empty result clamps to the last valid page
 * (history entry replaced). There are no edit or delete controls; report decisions stay on
 * each report.
 */
export default function AdminActivityPage() {
  const { t } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    action: filterAction,
    adminId: filterAdminId,
    page: filterPage,
  } = readFilters(searchParams);
  const [adminDraft, setAdminDraft] = useState(filterAdminId);

  const { status, data, pagination, error, retry } = useAdminActions({
    action: filterAction,
    adminId: filterAdminId,
    page: filterPage,
  });

  // The input follows the URL when the query changes from outside (Clear filters, Back/Forward).
  useEffect(() => {
    setAdminDraft(filterAdminId);
  }, [filterAdminId]);

  const hasFilters = Boolean(filterAction || filterAdminId);
  const rows = Array.isArray(data) ? data : [];
  const total = Number(pagination?.total ?? 0);
  const lastPage = Math.max(1, Number(pagination?.last_page ?? 1));

  // A page past the end of a non-empty result is clamped to the last valid page: replace the
  // history entry and refetch it; the skeleton stays up meanwhile so the empty copy never flashes.
  const outOfRange = status === "success" && total > 0 && filterPage > lastPage;

  useEffect(() => {
    if (!outOfRange) return;
    setSearchParams(
      buildSearchParams({
        action: filterAction,
        adminId: filterAdminId,
        page: lastPage,
      }),
      { replace: true }
    );
  }, [outOfRange, lastPage, filterAction, filterAdminId, setSearchParams]);

  let meta;
  if (status === "success" && pagination && !outOfRange) {
    if (hasFilters) {
      meta =
        total === 1
          ? t("admin.activity.metaFilteredOne")
          : fillTemplate(t("admin.activity.metaFiltered"), {
              count: formatCount(total),
            });
    } else {
      meta =
        total === 1
          ? t("admin.activity.metaAllOne")
          : fillTemplate(t("admin.activity.metaAll"), {
              count: formatCount(total),
            });
    }
  }

  // Any filter change starts again at page 1; a page change keeps the active filters.
  const applyParams = (patch) => {
    const next = buildSearchParams({
      action: filterAction,
      adminId: filterAdminId,
      page: 1,
      ...patch,
    });
    if (next.toString() === searchParams.toString()) return;
    setSearchParams(next);
  };

  const submitFilters = (event) => {
    event.preventDefault();
    applyParams({ adminId: normalizeId(adminDraft) });
  };

  const clearFilters = () => {
    setAdminDraft("");
    setSearchParams(new URLSearchParams());
  };

  const actionOptions = [
    { value: "", label: t("admin.activity.allActions") },
    ...ADMIN_ACTION_TYPES.map((value) => ({ value, label: adminActionLabel(value, t) })),
  ];

  return (
    <section>
      <AdminPageHeader
        title={t("admin.activity.title")}
        description={t("admin.activity.subtitle")}
      />

      <div className="mt-6 space-y-4">
        <div className={`p-4 sm:p-5 ${ADMIN_CARD}`}>
          <form
            onSubmit={submitFilters}
            noValidate
            className="flex flex-wrap items-end gap-3"
          >
            <AdminSelect
              id="activity-filter-action"
              label={t("admin.activity.filterAction")}
              value={filterAction}
              onChange={(value) => applyParams({ action: value })}
              options={actionOptions}
              className="w-full sm:w-60"
            />

            <div className="w-full min-w-0 sm:w-40">
              <label
                htmlFor="activity-filter-admin"
                className={`block font-medium text-gray-700 ${ADMIN_HELPER_SIZE}`}
              >
                {t("admin.activity.filterAdminId")}
              </label>
              <input
                id="activity-filter-admin"
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                value={adminDraft}
                onChange={(event) => setAdminDraft(event.target.value)}
                placeholder={t("admin.activity.adminPlaceholder")}
                className={`mt-1.5 tabular-nums ${INPUT_CLASS}`}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button type="submit" className={`${ADMIN_SECONDARY_BUTTON} h-10 px-4`}>
                <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                {t("admin.activity.applyFilters")}
              </button>
              {hasFilters && (
                <button type="button" onClick={clearFilters} className={CLEAR_BUTTON}>
                  <X className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {t("admin.activity.clearFilters")}
                </button>
              )}
            </div>
          </form>
        </div>

        <AdminPanel title={t("admin.activity.panelTitle")} meta={meta} padded={false}>
          {(status === "loading" || outOfRange) && <ActivitySkeleton />}

          {status === "error" && (
            <div className="px-5 pb-5 sm:px-6 sm:pb-6">
              <div
                role="alert"
                className="flex flex-col items-start gap-3 rounded-xl bg-red-50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <p className="flex items-start gap-2 text-sm font-medium text-red-700">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  {getErrorMessage(error, t("admin.activity.loadError"))}
                </p>
                <button type="button" onClick={retry} className={ADMIN_PRIMARY_BUTTON}>
                  {t("admin.activity.retry")}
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
                    ? t("admin.activity.emptyFiltered")
                    : t("admin.activity.empty")}
                </AdminEmptyState>
              </div>
            ) : (
              <>
                <div
                  className={`hidden gap-x-4 ${ROW_COLUMNS_XL} border-t border-gray-200/70 bg-gray-50/60 px-5 py-2.5 font-semibold sm:px-6 xl:grid xl:items-center ${ADMIN_HELPER_TEXT}`}
                >
                  <span>{t("admin.activity.colAdmin")}</span>
                  <span>{t("admin.activity.colAction")}</span>
                  <span>{t("admin.activity.colTarget")}</span>
                  <span>{t("admin.activity.colReason")}</span>
                  <span>{t("admin.activity.colTime")}</span>
                </div>

                <ul className="divide-y divide-gray-200/70">
                  {rows.map((entry) => (
                    <ActionRow key={entry.id} entry={entry} />
                  ))}
                </ul>

                <AdminPagination
                  page={pagination?.current_page ?? filterPage}
                  lastPage={pagination?.last_page ?? 1}
                  onChange={(page) => applyParams({ page })}
                  className="border-t border-gray-200/70 px-5 py-4 sm:px-6"
                />
              </>
            ))}
        </AdminPanel>
      </div>
    </section>
  );
}
