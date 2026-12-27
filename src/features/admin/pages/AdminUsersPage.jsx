import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlertTriangle, Search, X } from "lucide-react";
import { USER_ROLES } from "@/constants/admin";
import { AVATAR } from "@/constants/profile";
import { useI18n } from "@/i18n/languageContext";
import { getErrorMessage } from "@/lib/apiClient";
import { formatShortDate, formatTime } from "@/lib/format";
import { fillTemplate, formatCount } from "../format";
import useAdminUsers from "../hooks/useAdminUsers";
import { userRoleLabel } from "../labels";
import {
  ADMIN_CARD,
  ADMIN_FOCUS_RING,
  ADMIN_HELPER_SIZE,
  ADMIN_HELPER_TEXT,
  ADMIN_SECONDARY_BUTTON,
} from "../ui";
import AdminEmptyState from "../components/AdminEmptyState";
import AdminPageHeader from "../components/AdminPageHeader";
import AdminPagination from "../components/AdminPagination";
import AdminPanel from "../components/AdminPanel";
import AdminSelect from "../components/AdminSelect";
import UserRoleBadge from "../components/UserRoleBadge";
import UserStatusBadge from "../components/UserStatusBadge";
import UsersSkeleton from "../components/UsersSkeleton";

// URL query keys mirror the backend GET /api/admin/users params (`suspended` is "1" or "0").
const SUSPENDED_VALUES = ["1", "0"];

// Desktop row columns: User, Email, Role, Status, District, Joined, Last active.
const ROW_COLUMNS_XL =
  "xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1.7fr)_minmax(0,0.7fr)_minmax(0,0.9fr)_minmax(0,0.85fr)_minmax(0,0.95fr)_minmax(0,1.05fr)]";
const ROW_GRID = `grid grid-cols-1 gap-x-4 gap-y-2.5 sm:grid-cols-2 lg:grid-cols-4 ${ROW_COLUMNS_XL} xl:items-center`;
const ROW_LINK = `${ROW_GRID} px-5 py-4 tabular-nums transition-colors hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-green-600/50 sm:px-6`;
const RETRY_BUTTON = `inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-ink px-4 text-sm font-semibold text-white transition-colors hover:bg-ink-hover ${ADMIN_FOCUS_RING}`;
const CLEAR_BUTTON = `inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-sm font-semibold text-green-700 transition-colors hover:bg-green-50 ${ADMIN_FOCUS_RING}`;

/** Read the user filters from the URL query, ignoring unknown values and bad pages. */
function readFilters(searchParams) {
  const search = (searchParams.get("search") ?? "").trim();
  const roleRaw = searchParams.get("role");
  const role = USER_ROLES.includes(roleRaw) ? roleRaw : "";
  const suspendedRaw = searchParams.get("suspended");
  const suspended = SUSPENDED_VALUES.includes(suspendedRaw) ? suspendedRaw : "";
  const rawPage = searchParams.get("page") ?? "";
  const pageNumber = /^\d+$/.test(rawPage) ? Number(rawPage) : 1;
  const page = Number.isSafeInteger(pageNumber) && pageNumber >= 1 ? pageNumber : 1;

  return { search, role, suspended, page };
}

/** Build the canonical URL query for the filters (page 1 is left out; empty filters dropped). */
function buildSearchParams({ search, role, suspended, page }) {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (role) params.set("role", role);
  if (suspended === "1" || suspended === "0") params.set("suspended", suspended);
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

/** One clickable user row: every field is plain text (never HTML); the whole row is a link. */
function UserRow({ user }) {
  const { t } = useI18n();
  const joined = formatShortDate(user.created_at);
  const lastActiveDate = formatShortDate(user.last_active_at);
  const lastActiveTime = formatTime(user.last_active_at);

  return (
    <li>
      <Link to={`/admin/users/${user.id}`} className={ROW_LINK}>
        <div className="flex min-w-0 items-center gap-2.5">
          <img
            src={user.avatar_url || AVATAR.fallback}
            alt=""
            className="h-9 w-9 shrink-0 rounded-full border border-gray-200 object-cover"
          />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-gray-900">
              {user.name}
            </span>
            <span className={`mt-0.5 block ${ADMIN_HELPER_TEXT}`}>#{user.id}</span>
          </span>
        </div>

        <Cell label={t("admin.users.colEmail")}>
          <span className="block truncate text-sm text-gray-900">{user.email || "—"}</span>
        </Cell>

        <Cell label={t("admin.users.colRole")}>
          <UserRoleBadge role={user.role} />
        </Cell>

        <Cell label={t("admin.users.colStatus")}>
          <UserStatusBadge suspended={Boolean(user.suspended_at)} />
        </Cell>

        <Cell label={t("admin.users.colDistrict")}>
          <span className="block truncate text-sm text-gray-900">{user.district || "—"}</span>
        </Cell>

        <Cell label={t("admin.users.colJoined")}>
          <time dateTime={user.created_at ?? undefined} className="block text-sm text-gray-900">
            {joined ?? "—"}
          </time>
        </Cell>

        <Cell label={t("admin.users.colLastActive")}>
          {lastActiveDate ? (
            <time
              dateTime={user.last_active_at ?? undefined}
              className="block tabular-nums"
            >
              <span className="block text-sm text-gray-900">{lastActiveDate}</span>
              {lastActiveTime && (
                <span className={`block ${ADMIN_HELPER_TEXT}`}>{lastActiveTime}</span>
              )}
            </time>
          ) : (
            <span className="block text-sm text-gray-600">{t("admin.users.never")}</span>
          )}
        </Cell>
      </Link>
    </li>
  );
}

/**
 * /admin/users — users list (FE-9.5.2, plan §3.9, decisions UI19 + UI22).
 * Reads search / role / suspended / page from the URL query (the page's single source of
 * truth), loads GET /api/admin/users through useAdminUsers and lists each user as a clickable
 * row to /admin/users/:id. The search box is applied on submit (Enter or the Search button);
 * filter changes reset to page 1. Invalid URL values are ignored. A page past the end of a
 * non-empty result is clamped to the last valid page (history entry replaced).
 */
export default function AdminUsersPage() {
  const { t } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    search: filterSearch,
    role: filterRole,
    suspended: filterSuspended,
    page: filterPage,
  } = readFilters(searchParams);
  const [searchDraft, setSearchDraft] = useState(filterSearch);
  const { status, data, pagination, error, retry } = useAdminUsers({
    search: filterSearch,
    role: filterRole,
    suspended: filterSuspended,
    page: filterPage,
  });

  // The input follows the URL when the query changes from outside (Clear filters, Back/Forward).
  useEffect(() => {
    setSearchDraft(filterSearch);
  }, [filterSearch]);

  const hasFilters = Boolean(filterSearch || filterRole || filterSuspended);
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
        search: filterSearch,
        role: filterRole,
        suspended: filterSuspended,
        page: lastPage,
      }),
      { replace: true }
    );
  }, [outOfRange, lastPage, filterSearch, filterRole, filterSuspended, setSearchParams]);

  const meta =
    status === "success" && pagination && !outOfRange
      ? hasFilters
        ? total === 1
          ? t("admin.users.metaFilteredOne")
          : fillTemplate(t("admin.users.metaFiltered"), { count: formatCount(total) })
        : total === 1
          ? t("admin.users.metaAllOne")
          : fillTemplate(t("admin.users.metaAll"), { count: formatCount(total) })
      : undefined;

  // Any filter change starts again at page 1; a page change keeps the active filters.
  const applyParams = (patch) => {
    const next = buildSearchParams({
      search: filterSearch,
      role: filterRole,
      suspended: filterSuspended,
      page: 1,
      ...patch,
    });
    if (next.toString() === searchParams.toString()) return;
    setSearchParams(next);
  };

  const submitSearch = (event) => {
    event.preventDefault();
    applyParams({ search: searchDraft.trim() });
  };

  const clearFilters = () => {
    setSearchDraft("");
    setSearchParams(new URLSearchParams());
  };

  const roleOptions = [
    { value: "", label: t("admin.users.allRoles") },
    ...USER_ROLES.map((value) => ({ value, label: userRoleLabel(value, t) })),
  ];
  const suspendedOptions = [
    { value: "", label: t("admin.users.allStatuses") },
    { value: "1", label: t("admin.users.statusSuspended") },
    { value: "0", label: t("admin.users.statusActive") },
  ];

  return (
    <section>
      <AdminPageHeader title={t("admin.users.title")} description={t("admin.users.subtitle")} />

      <div className="mt-6 space-y-4">
        <div className={`p-4 sm:p-5 ${ADMIN_CARD}`}>
          <form
            onSubmit={submitSearch}
            noValidate
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,22rem)_minmax(0,13rem)_minmax(0,13rem)_auto] lg:items-end"
          >
            <div className="min-w-0 sm:col-span-2 lg:col-span-1">
              <label
                htmlFor="users-filter-search"
                className={`block font-medium text-gray-700 ${ADMIN_HELPER_SIZE}`}
              >
                {t("admin.users.filterSearch")}
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="relative min-w-0 flex-1">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500"
                    aria-hidden="true"
                  />
                  <input
                    id="users-filter-search"
                    type="search"
                    value={searchDraft}
                    onChange={(event) => setSearchDraft(event.target.value)}
                    placeholder={t("admin.users.searchPlaceholder")}
                    className={`h-10 w-full rounded-lg border border-gray-200 bg-surface pl-9 pr-3 text-sm text-gray-900 transition-colors placeholder:text-gray-500 hover:border-gray-300 ${ADMIN_FOCUS_RING}`}
                  />
                </div>
                <button
                  type="submit"
                  className={`${ADMIN_SECONDARY_BUTTON} h-10 px-4`}
                >
                  <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {t("admin.users.searchAction")}
                </button>
              </div>
            </div>

            <AdminSelect
              id="users-filter-role"
              label={t("admin.users.filterRole")}
              value={filterRole}
              onChange={(value) => applyParams({ role: value })}
              options={roleOptions}
            />
            <AdminSelect
              id="users-filter-suspended"
              label={t("admin.users.filterSuspended")}
              value={filterSuspended}
              onChange={(value) => applyParams({ suspended: value })}
              options={suspendedOptions}
            />

            {hasFilters && (
              <button type="button" onClick={clearFilters} className={CLEAR_BUTTON}>
                <X className="h-4 w-4 shrink-0" aria-hidden="true" />
                {t("admin.users.clearFilters")}
              </button>
            )}
          </form>
        </div>

        <AdminPanel title={t("admin.users.listTitle")} meta={meta} padded={false}>
          {(status === "loading" || outOfRange) && <UsersSkeleton />}

          {status === "error" && (
            <div className="px-5 pb-5 sm:px-6 sm:pb-6">
              <div
                role="alert"
                className="flex flex-col items-start gap-3 rounded-xl bg-red-50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <p className="flex items-start gap-2 text-sm font-medium text-red-700">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  {getErrorMessage(error, t("admin.users.loadError"))}
                </p>
                <button type="button" onClick={retry} className={RETRY_BUTTON}>
                  {t("admin.users.retry")}
                </button>
              </div>
            </div>
          )}

          {status === "success" &&
            !outOfRange &&
            (rows.length === 0 ? (
              <div className="px-5 pb-5 sm:px-6 sm:pb-6">
                <AdminEmptyState>
                  {hasFilters ? t("admin.users.emptyFiltered") : t("admin.users.empty")}
                </AdminEmptyState>
              </div>
            ) : (
              <>
                <div
                  className={`hidden gap-x-4 ${ROW_COLUMNS_XL} border-t border-gray-200/70 bg-gray-50/60 px-5 py-2.5 font-semibold sm:px-6 xl:grid xl:items-center ${ADMIN_HELPER_TEXT}`}
                >
                  <span>{t("admin.users.colUser")}</span>
                  <span>{t("admin.users.colEmail")}</span>
                  <span>{t("admin.users.colRole")}</span>
                  <span>{t("admin.users.colStatus")}</span>
                  <span>{t("admin.users.colDistrict")}</span>
                  <span>{t("admin.users.colJoined")}</span>
                  <span>{t("admin.users.colLastActive")}</span>
                </div>

                <ul className="divide-y divide-gray-200/70">
                  {rows.map((user) => (
                    <UserRow key={user.id} user={user} />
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
