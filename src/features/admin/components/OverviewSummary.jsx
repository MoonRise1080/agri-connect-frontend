import { ADMIN_STATS_DAYS } from "@/constants/admin";
import { useI18n } from "@/i18n/languageContext";
import { fillTemplate, formatCount } from "../format";
import AdminPanel from "./AdminPanel";
import StatTile from "./StatTile";

/**
 * "At a glance" panel (FE-9.2, UI17): users (total / new / active 30 days), suspended
 * accounts, reports resolved in 30 days, contact reveals (total / 30 days) and the content
 * totals (produce, equipment, blog) as a single ledged panel instead of a grid of boxes.
 */
export default function OverviewSummary({ summary }) {
  const { t } = useI18n();
  const days = String(ADMIN_STATS_DAYS);

  return (
    <AdminPanel title={t("admin.overview.summaryTitle")} className="h-full">
      <dl className="mb-6 grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2">
        <StatTile
          label={t("admin.overview.usersTotal")}
          value={formatCount(summary?.users_total)}
          meta={fillTemplate(t("admin.overview.usersMeta"), {
            newCount: formatCount(summary?.users_new_30d),
            activeCount: formatCount(summary?.users_active_30d),
            days,
          })}
        />
        <StatTile
          label={t("admin.overview.suspendedTotal")}
          value={formatCount(summary?.suspended_total)}
        />
        <StatTile
          label={t("admin.overview.reportsResolved")}
          value={formatCount(summary?.reports_resolved_30d)}
          meta={fillTemplate(t("admin.overview.inPeriod"), { days })}
        />
        <StatTile
          label={t("admin.overview.contactReveals")}
          value={formatCount(summary?.contact_reveals_total)}
          meta={fillTemplate(t("admin.overview.periodCount"), {
            count: formatCount(summary?.contact_reveals_30d),
            days,
          })}
        />
      </dl>

      <div className="mt-auto border-t border-gray-200/70 pt-5">
        <h3 className="text-sm font-semibold text-gray-900">{t("admin.overview.contentTitle")}</h3>
        <dl className="mt-3 grid grid-cols-3 gap-4">
          <StatTile
            size="sm"
            label={t("admin.overview.produceTotal")}
            value={formatCount(summary?.produce_total)}
          />
          <StatTile
            size="sm"
            label={t("admin.overview.equipmentTotal")}
            value={formatCount(summary?.equipment_total)}
          />
          <StatTile
            size="sm"
            label={t("admin.overview.blogTotal")}
            value={formatCount(summary?.blog_total)}
          />
        </dl>
      </div>
    </AdminPanel>
  );
}
