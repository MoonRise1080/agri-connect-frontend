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
 * Loading skeleton for /admin/users/:id (FE-9.5): mirrors the main column (account facts,
 * activity counts) and the profile card in the side column.
 */
export default function UserDetailSkeleton() {
  const { t } = useI18n();

  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      data-testid="admin-user-detail-skeleton"
      className="grid gap-6 lg:grid-cols-12"
    >
      <span className="sr-only">{t("admin.userDetail.loading")}</span>

      <div className="order-2 space-y-6 lg:order-1 lg:col-span-8">
        <Block>
          <Bar className="h-5 w-28" />
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index}>
                <Bar className="h-3 w-20" />
                <Bar className="mt-2 h-4 w-32" />
              </div>
            ))}
          </div>
        </Block>

        <Block>
          <Bar className="h-5 w-24" />
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {Array.from({ length: 3 }, (_, index) => (
              <div key={index}>
                <Bar className="h-3 w-20" />
                <Bar className="mt-2 h-6 w-14" />
              </div>
            ))}
          </div>
          <Bar className="mt-6 h-px w-full rounded-none" />
          <Bar className="mt-4 h-4 w-20" />
          <div className="mt-3 grid grid-cols-2 gap-4">
            {Array.from({ length: 2 }, (_, index) => (
              <div key={index}>
                <Bar className="h-3 w-20" />
                <Bar className="mt-2 h-6 w-14" />
              </div>
            ))}
          </div>
        </Block>
      </div>

      <div className="order-1 lg:order-2 lg:col-span-4">
        <Block>
          <Bar className="h-5 w-24" />
          <div className="mt-4 flex items-start gap-3.5">
            <Bar className="h-14 w-14 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1">
              <Bar className="h-5 w-2/3" />
              <Bar className="mt-2 h-3 w-1/2" />
              <Bar className="mt-2 h-3 w-3/4" />
            </div>
          </div>
        </Block>
      </div>
    </div>
  );
}
