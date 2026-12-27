import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertTriangle, ExternalLink, Info, Search, X } from "lucide-react";
import { LISTING_TYPES } from "@/constants/admin";
import { useI18n } from "@/i18n/languageContext";
import { getErrorMessage } from "@/lib/apiClient";
import { formatShortDate, formatTime } from "@/lib/format";
import { fillTemplate, formatCount } from "../format";
import useAdminContactReveals from "../hooks/useAdminContactReveals";
import { reportTargetLabel } from "../labels";
import {
  ADMIN_CARD,
  ADMIN_FOCUS_RING,
  ADMIN_HELPER_SIZE,
  ADMIN_HELPER_TEXT,
  ADMIN_PRIMARY_BUTTON,
  ADMIN_SECONDARY_BUTTON,
} from "../ui";
import AdminEmptyState from "../components/AdminEmptyState";
import AdminPageHeader from "../components/AdminPageHeader";
import AdminPagination from "../components/AdminPagination";
import AdminPanel from "../components/AdminPanel";
import AdminSelect from "../components/AdminSelect";
import AdminUserLink from "../components/AdminUserLink";
import ContactRevealsSkeleton from "../components/ContactRevealsSkeleton";
import ContactRevealSummary from "../components/ContactRevealSummary";

// Desktop row columns: Viewer, Seller, Listing, Revealed.
const ROW_COLUMNS_XL =
  "xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1.55fr)_minmax(0,1.05fr)_minmax(0,1.05fr)]";
const ROW_GRID = `grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2 ${ROW_COLUMNS_XL} xl:items-center`;
const INPUT_CLASS = `h-10 w-full min-w-0 rounded-lg border border-gray-200 bg-surface px-3 text-sm text-gray-900 transition-colors placeholder:text-gray-500 hover:border-gray-300 ${ADMIN_FOCUS_RING}`;
const CLEAR_BUTTON = `inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-sm font-semibold text-green-700 transition-colors hover:bg-green-50 ${ADMIN_FOCUS_RING}`;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Positive integer URL/draft value as a canonical string, or "" when invalid / empty. */
function normalizeId(value) {
  const text = String(value ?? "").trim();
  if (!/^\d+$/.test(text)) return "";
  const number = Number(text);
  return Number.isSafeInteger(number) && number >= 1 ? String(number) : "";
}

/** "YYYY-MM-DD" only when it is a real calendar day; otherwise "". */
function normalizeDate(value) {
  const text = String(value ?? "").trim();
  if (!DATE_RE.test(text)) return "";
  const [year, month, day] = text.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
    ? text
    : "";
}

/** Read the reveal filters from the URL query, ignoring invalid values and bad pages. */
function readFilters(searchParams) {
  const viewerId = normalizeId(searchParams.get("viewer_id") ?? "");
  const sellerId = normalizeId(searchParams.get("seller_id") ?? "");
  const typeRaw = searchParams.get("type") ?? "";
  const type = LISTING_TYPES.includes(typeRaw) ? typeRaw : "";
  const from = normalizeDate(searchParams.get("from") ?? "");
  const to = normalizeDate(searchParams.get("to") ?? "");
  const rawPage = searchParams.get("page") ?? "";
  const pageNumber = /^\d+$/.test(rawPage) ? Number(rawPage) : 1;
  const page = Number.isSafeInteger(pageNumber) && pageNumber >= 1 ? pageNumber : 1;

  return { viewerId, sellerId, type, from, to, page };
}

/** Build the canonical URL query for the filters (page 1 is left out; empty filters dropped). */
function buildSearchParams({ viewerId, sellerId, type, from, to, page }) {
  const params = new URLSearchParams();
  if (viewerId) params.set("viewer_id", viewerId);
  if (sellerId) params.set("seller_id", sellerId);
  if (type) params.set("type", type);
  if (from) params.set("from", from);
  if (to) params.set("to", to);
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

/** "Produce listing #12" / "Equipment listing #204" linking to the public page in a new tab. */
function ListingLink({ type, id }) {
  const { t } = useI18n();
  const label = reportTargetLabel(type, t);
  const text = id ? `${label} #${id}` : label || "—";
  const isListing = LISTING_TYPES.includes(type) && Number(id) > 0;

  if (!isListing) {
    return <span className="block text-sm font-semibold text-gray-900">{text}</span>;
  }

  const href = type === "produce" ? `/produce/${id}` : `/equipment/${id}`;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={fillTemplate(t("admin.contactReveals.openListing"), {
        type: label,
        id,
      })}
      className={`group inline-flex max-w-full items-center gap-1 rounded-md text-sm font-semibold text-gray-900 transition-colors hover:text-green-700 ${ADMIN_FOCUS_RING}`}
    >
      <span className="truncate group-hover:underline">{text}</span>
      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-gray-500" aria-hidden="true" />
    </a>
  );
}

/** One reveal row: viewer, seller, listing link and revealed time (all values plain text). */
function RevealRow({ reveal }) {
  const { t } = useI18n();
  const dateLabel = formatShortDate(reveal.created_at);
  const timeLabel = formatTime(reveal.created_at);

  return (
    <li className={`${ROW_GRID} px-5 py-4 sm:px-6`}>
      <Cell label={t("admin.contactReveals.colViewer")}>
        <AdminUserLink user={reveal.viewer} />
      </Cell>

      <Cell label={t("admin.contactReveals.colSeller")}>
        <AdminUserLink user={reveal.seller} />
      </Cell>

      <Cell label={t("admin.contactReveals.colListing")}>
        <ListingLink type={reveal.listing_type} id={reveal.listing_id} />
      </Cell>

      <Cell label={t("admin.contactReveals.colRevealed")}>
        <time dateTime={reveal.created_at ?? undefined} className="block tabular-nums">
          <span className="block text-sm font-medium text-gray-900">{dateLabel ?? "—"}</span>
          {timeLabel && <span className={`block ${ADMIN_HELPER_TEXT}`}>{timeLabel}</span>}
        </time>
      </Cell>
    </li>
  );
}

/**
 * /admin/contact-reveals — contact-reveal log + 30-day summary (FE-9.7.2, plan §3.9,
 * decisions UI21 + UI22). The URL query viewer_id / seller_id / type / from / to / page is
 * the single source of truth: the Viewer ID, Seller ID and date fields apply on submit
 * (Enter or Apply filters), the listing type select applies at once, filter changes reset to
 * page 1 and invalid values are ignored. A From date after To shows an inline message and
 * sends nothing. An out-of-range page past a non-empty result clamps to the last valid page
 * (history entry replaced). The summary panel above always covers the last 30 days and has
 * its own loading / error states; only reveals from now on are logged.
 */
export default function AdminContactRevealsPage() {
  const { t } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    viewerId: filterViewerId,
    sellerId: filterSellerId,
    type: filterType,
    from: filterFrom,
    to: filterTo,
    page: filterPage,
  } = readFilters(searchParams);

  const [drafts, setDrafts] = useState({
    viewerId: filterViewerId,
    sellerId: filterSellerId,
    from: filterFrom,
    to: filterTo,
  });
  const [dateError, setDateError] = useState(false);

  const { status, data, pagination, error, retry } = useAdminContactReveals({
    viewerId: filterViewerId,
    sellerId: filterSellerId,
    type: filterType,
    from: filterFrom,
    to: filterTo,
    page: filterPage,
  });

  // The inputs follow the URL when the query changes from outside (Clear filters, Back/Forward).
  useEffect(() => {
    setDrafts({
      viewerId: filterViewerId,
      sellerId: filterSellerId,
      from: filterFrom,
      to: filterTo,
    });
    setDateError(false);
  }, [filterViewerId, filterSellerId, filterFrom, filterTo]);

  const hasFilters = Boolean(
    filterViewerId || filterSellerId || filterType || filterFrom || filterTo
  );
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
        viewerId: filterViewerId,
        sellerId: filterSellerId,
        type: filterType,
        from: filterFrom,
        to: filterTo,
        page: lastPage,
      }),
      { replace: true }
    );
  }, [
    outOfRange,
    lastPage,
    filterViewerId,
    filterSellerId,
    filterType,
    filterFrom,
    filterTo,
    setSearchParams,
  ]);

  let meta;
  if (status === "success" && pagination && !outOfRange) {
    if (hasFilters) {
      meta =
        total === 1
          ? t("admin.contactReveals.metaFilteredOne")
          : fillTemplate(t("admin.contactReveals.metaFiltered"), {
              count: formatCount(total),
            });
    } else {
      meta =
        total === 1
          ? t("admin.contactReveals.metaAllOne")
          : fillTemplate(t("admin.contactReveals.metaAll"), {
              count: formatCount(total),
            });
    }
  }

  // Any filter change starts again at page 1; a page change keeps the active filters.
  const applyParams = (patch) => {
    const next = buildSearchParams({
      viewerId: filterViewerId,
      sellerId: filterSellerId,
      type: filterType,
      from: filterFrom,
      to: filterTo,
      page: 1,
      ...patch,
    });
    if (next.toString() === searchParams.toString()) return;
    setSearchParams(next);
  };

  const updateDraft = (field, value) => {
    setDrafts((previous) => ({ ...previous, [field]: value }));
    setDateError(false);
  };

  const submitFilters = (event) => {
    event.preventDefault();
    const nextFrom = normalizeDate(drafts.from);
    const nextTo = normalizeDate(drafts.to);

    if (nextFrom && nextTo && nextFrom > nextTo) {
      setDateError(true);
      return;
    }

    if (dateError) setDateError(false);
    applyParams({
      viewerId: normalizeId(drafts.viewerId),
      sellerId: normalizeId(drafts.sellerId),
      from: nextFrom,
      to: nextTo,
    });
  };

  const clearFilters = () => {
    setDrafts({ viewerId: "", sellerId: "", from: "", to: "" });
    setDateError(false);
    setSearchParams(new URLSearchParams());
  };

  const typeOptions = [
    { value: "", label: t("admin.contactReveals.allTypes") },
    ...LISTING_TYPES.map((value) => ({ value, label: reportTargetLabel(value, t) })),
  ];

  return (
    <section>
      <AdminPageHeader
        title={t("admin.contactReveals.title")}
        description={t("admin.contactReveals.subtitle")}
      />

      <div className="mt-6 space-y-4">
        <p className="flex items-start gap-2 rounded-xl border border-gray-200 bg-surface px-4 py-3 text-sm leading-5 text-gray-700">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
          <span>{t("admin.contactReveals.logNote")}</span>
        </p>

        <ContactRevealSummary />

        <div className={`p-4 sm:p-5 ${ADMIN_CARD}`}>
          <form onSubmit={submitFilters} noValidate className="space-y-3">
            <div className="flex flex-wrap items-end gap-3">
              <div className="w-full min-w-0 sm:w-36">
                <label
                  htmlFor="contact-reveals-filter-viewer"
                  className={`block font-medium text-gray-700 ${ADMIN_HELPER_SIZE}`}
                >
                  {t("admin.contactReveals.filterViewerId")}
                </label>
                <input
                  id="contact-reveals-filter-viewer"
                  type="number"
                  min="1"
                  step="1"
                  inputMode="numeric"
                  value={drafts.viewerId}
                  onChange={(event) => updateDraft("viewerId", event.target.value)}
                  placeholder={t("admin.contactReveals.viewerPlaceholder")}
                  className={`mt-1.5 tabular-nums ${INPUT_CLASS}`}
                />
              </div>

              <div className="w-full min-w-0 sm:w-36">
                <label
                  htmlFor="contact-reveals-filter-seller"
                  className={`block font-medium text-gray-700 ${ADMIN_HELPER_SIZE}`}
                >
                  {t("admin.contactReveals.filterSellerId")}
                </label>
                <input
                  id="contact-reveals-filter-seller"
                  type="number"
                  min="1"
                  step="1"
                  inputMode="numeric"
                  value={drafts.sellerId}
                  onChange={(event) => updateDraft("sellerId", event.target.value)}
                  placeholder={t("admin.contactReveals.sellerPlaceholder")}
                  className={`mt-1.5 tabular-nums ${INPUT_CLASS}`}
                />
              </div>

              <AdminSelect
                id="contact-reveals-filter-type"
                label={t("admin.contactReveals.filterType")}
                value={filterType}
                onChange={(value) => applyParams({ type: value })}
                options={typeOptions}
                className="w-full sm:w-52"
              />

              <div className="w-full min-w-0 sm:w-44">
                <label
                  htmlFor="contact-reveals-filter-from"
                  className={`block font-medium text-gray-700 ${ADMIN_HELPER_SIZE}`}
                >
                  {t("admin.contactReveals.filterFrom")}
                </label>
                <input
                  id="contact-reveals-filter-from"
                  type="date"
                  value={drafts.from}
                  onChange={(event) => updateDraft("from", event.target.value)}
                  className={`mt-1.5 tabular-nums ${INPUT_CLASS}`}
                />
              </div>

              <div className="w-full min-w-0 sm:w-44">
                <label
                  htmlFor="contact-reveals-filter-to"
                  className={`block font-medium text-gray-700 ${ADMIN_HELPER_SIZE}`}
                >
                  {t("admin.contactReveals.filterTo")}
                </label>
                <input
                  id="contact-reveals-filter-to"
                  type="date"
                  value={drafts.to}
                  onChange={(event) => updateDraft("to", event.target.value)}
                  className={`mt-1.5 tabular-nums ${INPUT_CLASS}`}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button type="submit" className={`${ADMIN_SECONDARY_BUTTON} h-10 px-4`}>
                  <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {t("admin.contactReveals.applyFilters")}
                </button>
                {hasFilters && (
                  <button type="button" onClick={clearFilters} className={CLEAR_BUTTON}>
                    <X className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {t("admin.contactReveals.clearFilters")}
                  </button>
                )}
              </div>
            </div>

            {dateError && (
              <p role="alert" className="flex items-start gap-2 text-sm font-medium text-red-700">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                {t("admin.contactReveals.dateRangeError")}
              </p>
            )}
          </form>
        </div>

        <AdminPanel title={t("admin.contactReveals.panelTitle")} meta={meta} padded={false}>
          {(status === "loading" || outOfRange) && <ContactRevealsSkeleton />}

          {status === "error" && (
            <div className="px-5 pb-5 sm:px-6 sm:pb-6">
              <div
                role="alert"
                className="flex flex-col items-start gap-3 rounded-xl bg-red-50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <p className="flex items-start gap-2 text-sm font-medium text-red-700">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  {getErrorMessage(error, t("admin.contactReveals.loadError"))}
                </p>
                <button type="button" onClick={retry} className={ADMIN_PRIMARY_BUTTON}>
                  {t("admin.contactReveals.retry")}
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
                    ? t("admin.contactReveals.emptyFiltered")
                    : t("admin.contactReveals.empty")}
                </AdminEmptyState>
              </div>
            ) : (
              <>
                <div
                  className={`hidden gap-x-4 ${ROW_COLUMNS_XL} border-t border-gray-200/70 bg-gray-50/60 px-5 py-2.5 font-semibold sm:px-6 xl:grid xl:items-center ${ADMIN_HELPER_TEXT}`}
                >
                  <span>{t("admin.contactReveals.colViewer")}</span>
                  <span>{t("admin.contactReveals.colSeller")}</span>
                  <span>{t("admin.contactReveals.colListing")}</span>
                  <span>{t("admin.contactReveals.colRevealed")}</span>
                </div>

                <ul className="divide-y divide-gray-200/70">
                  {rows.map((reveal) => (
                    <RevealRow key={reveal.id} reveal={reveal} />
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
