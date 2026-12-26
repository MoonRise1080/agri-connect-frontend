import { LayoutDashboard } from "lucide-react";
import { useI18n } from "@/i18n/languageContext";

/**
 * /admin index (FE-9.1.5, UI23): placeholder until FE-9.2 brings the overview dashboard with
 * metric cards, 30-day charts, queue health and recent lists from GET /api/admin/stats.
 */
export default function AdminOverviewPage() {
  const { t } = useI18n();

  return (
    <section>
      <header>
        <h1 className="font-display text-[28px] font-bold leading-tight tracking-[-0.02em] text-gray-900 sm:text-[32px]">
          {t("admin.overview.title")}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-gray-600">{t("admin.overview.subtitle")}</p>
      </header>

      <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-gray-200 bg-surface p-6 sm:flex-row sm:items-start sm:gap-5 sm:p-8">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-700">
          <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="font-display text-lg font-semibold tracking-tight text-gray-900">
            {t("admin.overview.placeholderTitle")}
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-gray-600">
            {t("admin.overview.placeholderText")}
          </p>
        </div>
      </div>
    </section>
  );
}
