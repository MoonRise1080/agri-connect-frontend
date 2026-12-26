import { useI18n } from "@/i18n/languageContext";
import { ADMIN_CARD } from "../ui";

function Bar({ className = "" }) {
  return <span className={`block rounded-md bg-gray-200/70 ${className}`} aria-hidden="true" />;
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

/** Loading skeleton for the overview dashboard (FE-9.2, UI17): mirrors the panel rhythm. */
export default function OverviewSkeleton() {
  const { t } = useI18n();

  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      data-testid="admin-overview-skeleton"
      className="space-y-6"
    >
      <span className="sr-only">{t("admin.overview.loading")}</span>

      <div className="grid gap-6 lg:grid-cols-12">
        <Block className="lg:col-span-5">
          <Bar className="h-5 w-36" />
          <Bar className="mt-2 h-3 w-56" />
          <Bar className="mt-5 h-16 w-full rounded-xl" />
          <div className="mt-5 space-y-3">
            {Array.from({ length: 5 }, (_, index) => (
              <Bar key={index} className="h-4 w-full" />
            ))}
          </div>
        </Block>
        <Block className="lg:col-span-7">
          <Bar className="h-5 w-28" />
          <div className="mt-5 grid gap-6 sm:grid-cols-2">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index}>
                <Bar className="h-3 w-24" />
                <Bar className="mt-3 h-8 w-20" />
              </div>
            ))}
          </div>
          <div className="mt-6 border-t border-gray-200/70 pt-5">
            <Bar className="h-3 w-32" />
            <div className="mt-4 grid grid-cols-3 gap-4">
              {Array.from({ length: 3 }, (_, index) => (
                <Bar key={index} className="h-7 w-16" />
              ))}
            </div>
          </div>
        </Block>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {Array.from({ length: 4 }, (_, index) => (
          <Block key={index}>
            <Bar className="h-5 w-36" />
            <Bar className="mt-2 h-3 w-44" />
            <Bar className="mt-4 h-[208px] w-full rounded-xl" />
          </Block>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {Array.from({ length: 2 }, (_, index) => (
          <Block key={index}>
            <Bar className="h-5 w-32" />
            <div className="mt-5 space-y-4">
              {Array.from({ length: 3 }, (_, row) => (
                <Bar key={row} className="h-10 w-full" />
              ))}
            </div>
          </Block>
        ))}
      </div>
    </div>
  );
}
