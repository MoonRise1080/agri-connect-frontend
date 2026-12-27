import { useI18n } from "@/i18n/languageContext";

// Existing token tints only; the .dark overrides make the backgrounds dark and the text light.
const TONES = {
  suspended: "bg-red-50 text-red-700",
  active: "bg-green-50 text-green-800",
};

/**
 * Account status badge (FE-9.5): Suspended or Active, same pill style as StatusBadge.
 * `suspended` is true when `suspended_at` is set.
 */
export default function UserStatusBadge({ suspended = false }) {
  const { t } = useI18n();

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        suspended ? TONES.suspended : TONES.active
      }`}
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" aria-hidden="true" />
      {suspended ? t("admin.users.statusSuspended") : t("admin.users.statusActive")}
    </span>
  );
}
