import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Search, X } from "lucide-react";
import { toTitleCase } from "@/lib/format";
import { getErrorMessage } from "@/lib/apiClient";
import { useI18n } from "@/i18n/languageContext";
import { CONTENT_CONFIG } from "../content";
import { fillTemplate, formatCount } from "../format";
import useAdminContent from "../hooks/useAdminContent";
import {
  ADMIN_CARD,
  ADMIN_FOCUS_RING,
  ADMIN_HELPER_SIZE,
  ADMIN_HELPER_TEXT,
  ADMIN_SECONDARY_BUTTON,
} from "../ui";
import AdminEmptyState from "./AdminEmptyState";
import AdminPageHeader from "./AdminPageHeader";
import AdminPagination from "./AdminPagination";
import AdminPanel from "./AdminPanel";
import AdminSelect from "./AdminSelect";
import ContentDeleteDialog from "./ContentDeleteDialog";
import ContentRow, { CONTENT_ROW_COLUMNS_XL } from "./ContentRow";
import ContentSkeleton from "./ContentSkeleton";

const RETRY_BUTTON = `inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-ink px-4 text-sm font-semibold text-white transition-colors hover:bg-ink-hover ${ADMIN_FOCUS_RING}`;
const CLEAR_BUTTON = `inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-sm font-semibold text-green-700 transition-colors hover:bg-green-50 ${ADMIN_FOCUS_RING}`;

/** Read the content filters from the URL query, ignoring unknown categories and bad pages. */
function readFilters(searchParams, categories) {
  const search = (searchParams.get("search") ?? "").trim();
  const categoryRaw = searchParams.get("category") ?? "";
  const category = categories.includes(categoryRaw) ? categoryRaw : "";
  const rawPage = searchParams.get("page") ?? "";
  const pageNumber = /^\d+$/.test(rawPage) ? Number(rawPage) : 1;
  const page = Number.isSafeInteger(pageNumber) && pageNumber >= 1 ? pageNumber : 1;

  return { search, category, page };
}

/** Build the canonical URL query for the filters (page 1 is left out; empty filters dropped). */
function buildSearchParams({ search, category, page }) {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (category) params.set("category", category);
  if (page > 1) params.set("page", String(page));
  return params;
}

/**
 * Shared list page for /admin/produce, /admin/equipment and /admin/blog (FE-9.6.2, UI20).
 * The URL query `search` / `category` / `page` is the single source of truth: search is
 * applied on submit (Enter or the Search button) and trimmed, the category select applies at
 * once, filter changes reset to page 1 and invalid values are ignored. A page past the end of
 * a non-empty result clamps to the last valid page (history entry replaced). Rows show a
 * thumbnail via the photo helpers, owner, category, key fields, posted time, a View link to
 * the public page (new tab) and Delete → confirm dialog with an optional reason (≤
 * ADMIN_REASON_MAX) and permanent-deletion warning. A successful delete removes the row in
 * place and shows a notice; errors keep the row and stay in the dialog.
 */
export default function ContentListPage({ kind }) {
  const config = CONTENT_CONFIG[kind];
  const { t } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    search: filterSearch,
    category: filterCategory,
    page: filterPage,
  } = readFilters(searchParams, config.categories);
  const [searchDraft, setSearchDraft] = useState(filterSearch);
  const [notice, setNotice] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const { status, data, pagination, error, retry, removeItem } = useAdminContent(kind, {
    search: filterSearch,
    category: filterCategory,
    page: filterPage,
  });

  // The input follows the URL when the query changes from outside (Clear filters, Back/Forward).
  useEffect(() => {
    setSearchDraft(filterSearch);
  }, [filterSearch]);

  const hasFilters = Boolean(filterSearch || filterCategory);
  const rows = Array.isArray(data) ? data : [];
  const total = Number(pagination?.total ?? 0);
  const lastPage = Math.max(1, Number(pagination?.last_page ?? 1));

  // A page past the end of a non-empty result (or a page emptied by a delete) is clamped to the
  // last valid page: replace the history entry and refetch it; the skeleton stays up meanwhile.
  const outOfRange = status === "success" && total > 0 && filterPage > lastPage;

  useEffect(() => {
    if (!outOfRange) return;
    setSearchParams(
      buildSearchParams({
        search: filterSearch,
        category: filterCategory,
        page: lastPage,
      }),
      { replace: true }
    );
  }, [outOfRange, lastPage, filterSearch, filterCategory, setSearchParams]);

  let meta;
  if (status === "success" && pagination && !outOfRange) {
    const values = {
      count: formatCount(total),
      item: t(config.itemKey),
      items: t(config.itemsKey),
    };
    if (hasFilters) {
      meta = fillTemplate(
        t(total === 1 ? "admin.content.metaFilteredOne" : "admin.content.metaFiltered"),
        values
      );
    } else {
      meta = fillTemplate(
        t(total === 1 ? "admin.content.metaAllOne" : "admin.content.metaAll"),
        values
      );
    }
  }

  // Any filter change starts again at page 1; a page change keeps the active filters.
  const applyParams = (patch) => {
    const next = buildSearchParams({
      search: filterSearch,
      category: filterCategory,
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

  const openDelete = (item) => {
    setNotice(null);
    setDeleteTarget(item);
  };

  const handleDeleted = (item) => {
    removeItem(item.id);
    setDeleteTarget(null);
    setNotice({
      tone: "success",
      text: fillTemplate(t("admin.content.deletedNotice"), { title: item.title }),
    });
  };

  const categoryOptions = [
    { value: "", label: t("admin.content.allCategories") },
    ...config.categories.map((value) => ({ value, label: toTitleCase(value) })),
  ];

  return (
    <section>
      <AdminPageHeader title={t(config.titleKey)} description={t(config.subtitleKey)} />

      {notice && (
        <div
          role={notice.tone === "error" ? "alert" : "status"}
          className={`mt-5 flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm font-medium ${
            notice.tone === "error" ? "bg-red-50 text-red-700" : "bg-green-50 text-green-800"
          }`}
        >
          {notice.tone === "error" ? (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span className="min-w-0 break-words">{notice.text}</span>
        </div>
      )}

      <div className="mt-6 space-y-4">
        <div className={`p-4 sm:p-5 ${ADMIN_CARD}`}>
          <form
            onSubmit={submitSearch}
            noValidate
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,22rem)_minmax(0,14rem)_auto] lg:items-end"
          >
            <div className="min-w-0 sm:col-span-2 lg:col-span-1">
              <label
                htmlFor={`${kind}-filter-search`}
                className={`block font-medium text-gray-700 ${ADMIN_HELPER_SIZE}`}
              >
                {t("admin.content.filterSearch")}
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="relative min-w-0 flex-1">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500"
                    aria-hidden="true"
                  />
                  <input
                    id={`${kind}-filter-search`}
                    type="search"
                    value={searchDraft}
                    onChange={(event) => setSearchDraft(event.target.value)}
                    placeholder={t(config.searchPlaceholderKey)}
                    className={`h-10 w-full rounded-lg border border-gray-200 bg-surface pl-9 pr-3 text-sm text-gray-900 transition-colors placeholder:text-gray-500 hover:border-gray-300 ${ADMIN_FOCUS_RING}`}
                  />
                </div>
                <button type="submit" className={`${ADMIN_SECONDARY_BUTTON} h-10 px-4`}>
                  <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {t("admin.content.searchAction")}
                </button>
              </div>
            </div>

            <AdminSelect
              id={`${kind}-filter-category`}
              label={t("admin.content.filterCategory")}
              value={filterCategory}
              onChange={(value) => applyParams({ category: value })}
              options={categoryOptions}
            />

            {hasFilters && (
              <button type="button" onClick={clearFilters} className={CLEAR_BUTTON}>
                <X className="h-4 w-4 shrink-0" aria-hidden="true" />
                {t("admin.content.clearFilters")}
              </button>
            )}
          </form>
        </div>

        <AdminPanel title={t(config.panelTitleKey)} meta={meta} padded={false}>
          {(status === "loading" || outOfRange) && <ContentSkeleton label={t(config.loadingKey)} />}

          {status === "error" && (
            <div className="px-5 pb-5 sm:px-6 sm:pb-6">
              <div
                role="alert"
                className="flex flex-col items-start gap-3 rounded-xl bg-red-50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <p className="flex items-start gap-2 text-sm font-medium text-red-700">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  {getErrorMessage(error, t(config.loadErrorKey))}
                </p>
                <button type="button" onClick={retry} className={RETRY_BUTTON}>
                  {t("admin.content.retry")}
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
                    ? fillTemplate(t("admin.content.emptyFiltered"), {
                        items: t(config.itemsKey),
                      })
                    : t(config.emptyKey)}
                </AdminEmptyState>
              </div>
            ) : (
              <>
                <div
                  className={`hidden gap-x-4 ${CONTENT_ROW_COLUMNS_XL} border-t border-gray-200/70 bg-gray-50/60 px-5 py-2.5 font-semibold sm:px-6 xl:grid xl:items-center ${ADMIN_HELPER_TEXT}`}
                >
                  <span>{t("admin.content.colItem")}</span>
                  <span>{t("admin.content.colOwner")}</span>
                  <span>{t("admin.content.colCategory")}</span>
                  <span>{t(config.detailsLabelKey)}</span>
                  <span>{t("admin.content.colPosted")}</span>
                  <span className="text-right">{t("admin.content.colActions")}</span>
                </div>

                <ul className="divide-y divide-gray-200/70">
                  {rows.map((item) => (
                    <ContentRow key={item.id} kind={kind} item={item} onDelete={openDelete} />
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

      {deleteTarget && (
        <ContentDeleteDialog
          kind={kind}
          item={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onDeleted={handleDeleted}
        />
      )}
    </section>
  );
}
