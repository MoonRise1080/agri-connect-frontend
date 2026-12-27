import { Link } from "react-router-dom";
import { AlertTriangle } from "lucide-react";
import { ADMIN_STATS_DAYS } from "@/constants/admin";
import { AVATAR } from "@/constants/profile";
import { useI18n } from "@/i18n/languageContext";
import { getErrorMessage } from "@/lib/apiClient";
import useAdminContactRevealSummary from "../hooks/useAdminContactRevealSummary";
import { fillTemplate, formatCount } from "../format";
import {
  ADMIN_FOCUS_RING,
  ADMIN_HELPER_SIZE,
  ADMIN_HELPER_TEXT,
  ADMIN_PRIMARY_BUTTON,
} from "../ui";
import AdminEmptyState from "./AdminEmptyState";
import AdminPanel from "./AdminPanel";
import StatTile from "./StatTile";

function Bar({ className = "" }) {
  return (
    <span
      className={`block animate-pulse rounded-md bg-gray-200/70 motion-reduce:animate-none ${className}`}
      aria-hidden="true"
    />
  );
}

/** Ranked list (Top viewers / Top sellers) of the 30-day summary; each row links to the user. */
function TopUserList({ title, rows, days, kind }) {
  const { t } = useI18n();
  const revealCount = (count) =>
    fillTemplate(
      t(
        Number(count) === 1
          ? "admin.contactReveals.revealCountOne"
          : "admin.contactReveals.revealCount"
      ),
      { count: formatCount(count) }
    );

  return (
    <div className="min-w-0">
      <h3 className={`font-semibold text-gray-700 ${ADMIN_HELPER_SIZE}`}>{title}</h3>
      {rows.length === 0 ? (
        <AdminEmptyState className="mt-2 min-h-0 py-4">
          {fillTemplate(t("admin.contactReveals.summaryEmpty"), { days })}
        </AdminEmptyState>
      ) : (
        <ol className="mt-1.5 space-y-0.5" data-testid={`contact-summary-${kind}`}>
          {rows.map((row, index) => {
            const user = row.user;
            const body = (
              <>
                <span
                  className={`w-4 shrink-0 text-right font-semibold tabular-nums text-gray-500 ${ADMIN_HELPER_SIZE}`}
                >
                  {index + 1}
                </span>
                <img
                  src={user?.avatar_url || AVATAR.fallback}
                  alt=""
                  className="h-8 w-8 shrink-0 rounded-full border border-gray-200 object-cover"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-gray-900 group-hover:text-green-700 group-hover:underline">
                    {user ? user.name : t("admin.common.accountUnavailable")}
                  </span>
                  {user && (
                    <span className={`block truncate ${ADMIN_HELPER_TEXT}`}>
                      {[`#${user.id}`, user.district].filter(Boolean).join(" · ")}
                    </span>
                  )}
                </span>
                <span className="shrink-0 whitespace-nowrap text-[13px] font-semibold leading-5 text-gray-900 tabular-nums">
                  {revealCount(row.count)}
                </span>
              </>
            );

            return (
              <li key={user?.id ?? index}>
                {user ? (
                  <Link
                    to={`/admin/users/${user.id}`}
                    className={`group flex min-w-0 items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-gray-50 ${ADMIN_FOCUS_RING}`}
                  >
                    {body}
                  </Link>
                ) : (
                  <div className="flex min-w-0 items-center gap-2.5 px-2 py-1.5">{body}</div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

/**
 * 30-day contact-reveal summary panel (FE-9.7.2, UI21): total reveals plus the top viewers
 * and top sellers, side by side, from GET /api/admin/contact-reveals/summary?days=30. It
 * always covers the last ADMIN_STATS_DAYS days (independent of the reveal-log filters) and
 * owns its loading skeleton and inline error + Retry, so a summary failure never blocks the
 * reveal log.
 */
export default function ContactRevealSummary({ days = ADMIN_STATS_DAYS }) {
  const { t } = useI18n();
  const { status, data, error, retry } = useAdminContactRevealSummary(days);
  const title = fillTemplate(t("admin.contactReveals.summaryTitle"), { days });
  const meta = fillTemplate(t("admin.contactReveals.summaryMeta"), { days });
  const windowDays = status === "success" && data?.days ? data.days : days;
  const viewers = Array.isArray(data?.top_viewers) ? data.top_viewers : [];
  const sellers = Array.isArray(data?.top_sellers) ? data.top_sellers : [];

  return (
    <AdminPanel title={title} meta={meta}>
      {status === "loading" && (
        <div
          role="status"
          aria-busy="true"
          aria-live="polite"
          data-testid="admin-contact-summary-skeleton"
        >
          <span className="sr-only">{t("admin.contactReveals.summaryLoading")}</span>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,11rem)_minmax(0,1fr)_minmax(0,1fr)] lg:gap-8">
            <div>
              <Bar className="h-4 w-24" />
              <Bar className="mt-3 h-8 w-16" />
              <Bar className="mt-3 h-3 w-32" />
            </div>
            {[0, 1].map((column) => (
              <div key={column}>
                <Bar className="h-4 w-24" />
                <div className="mt-2 space-y-2">
                  {Array.from({ length: 3 }, (_, row) => (
                    <div key={row} className="flex items-center gap-2.5">
                      <Bar className="h-8 w-8 shrink-0 rounded-full" />
                      <div className="min-w-0 flex-1">
                        <Bar className="h-4 w-2/3" />
                        <Bar className="mt-1.5 h-3 w-1/3" />
                      </div>
                      <Bar className="h-3 w-14" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {status === "error" && (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-xl bg-red-50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="flex items-start gap-2 text-sm font-medium text-red-700">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {getErrorMessage(error, t("admin.contactReveals.summaryLoadError"))}
          </p>
          <button type="button" onClick={retry} className={ADMIN_PRIMARY_BUTTON}>
            {t("admin.contactReveals.retry")}
          </button>
        </div>
      )}

      {status === "success" && data && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,11rem)_minmax(0,1fr)_minmax(0,1fr)] lg:gap-8">
          <dl className="min-w-0">
            <StatTile
              label={t("admin.contactReveals.total")}
              value={formatCount(data.total)}
              meta={fillTemplate(t("admin.contactReveals.totalMeta"), { days: windowDays })}
            />
          </dl>
          <TopUserList
            title={t("admin.contactReveals.topViewers")}
            rows={viewers}
            days={windowDays}
            kind="viewers"
          />
          <TopUserList
            title={t("admin.contactReveals.topSellers")}
            rows={sellers}
            days={windowDays}
            kind="sellers"
          />
        </div>
      )}
    </AdminPanel>
  );
}
