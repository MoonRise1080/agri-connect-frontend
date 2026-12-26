import { AlertTriangle } from "lucide-react";
import { useI18n } from "@/i18n/languageContext";
import { getErrorMessage } from "@/lib/apiClient";
import { ADMIN_CARD } from "../ui";
import useAdminStats from "../hooks/useAdminStats";
import AdminPageHeader from "../components/AdminPageHeader";
import OverviewQueueHealth from "../components/OverviewQueueHealth";
import OverviewSummary from "../components/OverviewSummary";
import OverviewTrendCharts from "../components/OverviewTrendCharts";
import OverviewRecentReports from "../components/OverviewRecentReports";
import OverviewRecentUsers from "../components/OverviewRecentUsers";
import OverviewSkeleton from "../components/OverviewSkeleton";

const RETRY_BUTTON =
  "inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-ink px-4 text-sm font-semibold text-white transition-colors hover:bg-ink-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600/50";

/**
 * /admin overview dashboard (FE-9.2, UI17 + UI23): fetches GET /api/admin/stats once through
 * useAdminStats and lays out the queue health block, the "At a glance" numbers, the four
 * 30-day MUI X Charts trend panels and the latest reports / newest users lists. Loading
 * skeleton, error + retry and zero/empty states are handled here; all text is rendered as
 * text (never HTML).
 */
export default function AdminOverviewPage() {
  const { t } = useI18n();
  const { status, data, error, retry } = useAdminStats();

  return (
    <section>
      <AdminPageHeader
        title={t("admin.overview.title")}
        description={t("admin.overview.subtitle")}
      />

      <div className="mt-6">
        {status === "loading" && <OverviewSkeleton />}

        {status === "error" && (
          <div
            role="alert"
            className={`flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between ${ADMIN_CARD}`}
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
              <p className="text-sm font-medium text-gray-900">
                {getErrorMessage(error, t("admin.overview.loadError"))}
              </p>
            </div>
            <button type="button" onClick={retry} className={RETRY_BUTTON}>
              {t("admin.overview.retry")}
            </button>
          </div>
        )}

        {status === "success" && data && (
          <div className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <OverviewQueueHealth summary={data.summary} queue={data.queue} />
              </div>
              <div className="lg:col-span-7">
                <OverviewSummary summary={data.summary} />
              </div>
            </div>

            <OverviewTrendCharts stats={data} />

            <div className="grid gap-6 lg:grid-cols-2">
              <OverviewRecentReports reports={data.recent?.reports} />
              <OverviewRecentUsers users={data.recent?.users} />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
