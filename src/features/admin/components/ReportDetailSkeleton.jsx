import { useI18n } from "@/i18n/languageContext";
import { ADMIN_CARD } from "../ui";

function Bar({ className = "" }) {
  return (
    <span
      className={`block animate-pulse rounded-md bg-gray-200/70 motion-reduce:animate-none ${className}`}
      aria-hidden="true"
    />
  );
}

function Block({ className = "", children }) {
  return (
    <div
      className={`animate-pulse p-5 motion-reduce:animate-none sm:p-6 ${ADMIN_CARD} ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Loading skeleton for /admin/reports/:id (FE-9.4): mirrors the main column (snapshot, AI
 * review, decision) and side column (report details, reporter, reported user).
 */
export default function ReportDetailSkeleton() {
  const { t } = useI18n();

  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      data-testid="admin-report-detail-skeleton"
      className="grid gap-6 lg:grid-cols-12"
    >
      <span className="sr-only">{t("admin.reportDetail.loading")}</span>

      <div className="order-2 space-y-6 lg:order-1 lg:col-span-8">
        <Block>
          <Bar className="h-5 w-28" />
          <Bar className="mt-2 h-3 w-64" />
          <Bar className="mt-5 h-6 w-2/3" />
          <Bar className="mt-3 h-4 w-full" />
          <Bar className="mt-2 h-4 w-5/6" />
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index}>
                <Bar className="h-3 w-20" />
                <Bar className="mt-2 h-4 w-32" />
              </div>
            ))}
          </div>
        </Block>

        <Block>
          <Bar className="h-5 w-24" />
          <Bar className="mt-4 h-12 w-full rounded-xl" />
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {Array.from({ length: 3 }, (_, index) => (
              <div key={index}>
                <Bar className="h-3 w-16" />
                <Bar className="mt-2 h-5 w-20" />
              </div>
            ))}
          </div>
          <Bar className="mt-4 h-4 w-full" />
          <Bar className="mt-2 h-4 w-4/5" />
        </Block>

        <Block>
          <Bar className="h-5 w-24" />
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {Array.from({ length: 4 }, (_, index) => (
              <Bar key={index} className="h-20 w-full rounded-xl" />
            ))}
          </div>
          <Bar className="mt-4 h-4 w-1/3" />
          <Bar className="mt-4 h-24 w-full rounded-xl" />
        </Block>
      </div>

      <div className="order-1 space-y-6 lg:order-2 lg:col-span-4">
        {Array.from({ length: 3 }, (_, index) => (
          <Block key={index}>
            <Bar className="h-5 w-28" />
            <Bar className="mt-4 h-10 w-full" />
            <Bar className="mt-2 h-4 w-2/3" />
          </Block>
        ))}
      </div>
    </div>
  );
}
