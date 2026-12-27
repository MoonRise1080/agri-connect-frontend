import { useI18n } from "@/i18n/languageContext";

function Bar({ className = "" }) {
  return (
    <span
      className={`block animate-pulse rounded-md bg-gray-200/70 motion-reduce:animate-none ${className}`}
      aria-hidden="true"
    />
  );
}

/**
 * Loading skeleton for the contact-reveal log (FE-9.7.2): six pulse rows inside the list
 * panel, mirroring the stacked mobile cards / four-column desktop rows (viewer, seller,
 * listing, revealed time).
 */
export default function ContactRevealsSkeleton() {
  const { t } = useI18n();

  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      data-testid="admin-contact-reveals-skeleton"
      className="px-5 pb-5 pt-3 sm:px-6 sm:pb-6"
    >
      <span className="sr-only">{t("admin.contactReveals.loading")}</span>
      <div className="space-y-3">
        {Array.from({ length: 6 }, (_, index) => (
          <div
            key={index}
            className="grid grid-cols-1 gap-x-4 gap-y-3 rounded-xl border border-gray-200/70 p-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            {[0, 1].map((column) => (
              <div key={column} className="flex items-center gap-2.5">
                <Bar className="h-9 w-9 shrink-0 rounded-full" />
                <div className="min-w-0 flex-1">
                  <Bar className="h-4 w-3/4" />
                  <Bar className="mt-2 h-3 w-1/2" />
                </div>
              </div>
            ))}
            <div>
              <Bar className="h-4 w-2/3" />
              <Bar className="mt-2 h-3 w-1/3" />
            </div>
            <div>
              <Bar className="h-4 w-1/2" />
              <Bar className="mt-2 h-3 w-1/3" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
