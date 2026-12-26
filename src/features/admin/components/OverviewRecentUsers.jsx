import { Link } from "react-router-dom";
import { AVATAR } from "@/constants/profile";
import { useI18n } from "@/i18n/languageContext";
import { formatShortDate } from "@/lib/format";
import { fillTemplate } from "../format";
import { ADMIN_HELPER_TEXT, LIST_ROW_LINK, PANEL_ACTION_LINK } from "../ui";
import AdminEmptyState from "./AdminEmptyState";
import AdminPanel from "./AdminPanel";

/**
 * Newest users panel (FE-9.2, UI17): the newest AdminUserResource rows from `recent.users`;
 * each row links to /admin/users/:id and shows public fields only (avatar, name, district,
 * join date — never email/phone/NID).
 */
export default function OverviewRecentUsers({ users = [] }) {
  const { t } = useI18n();
  const items = Array.isArray(users) ? users : [];

  return (
    <AdminPanel
      title={t("admin.overview.recentUsersTitle")}
      action={
        <Link to="/admin/users" className={PANEL_ACTION_LINK}>
          {t("admin.overview.allUsers")}
        </Link>
      }
      padded={false}
      className="h-full"
    >
      {items.length === 0 ? (
        <div className="px-5 pb-5 sm:px-6 sm:pb-6">
          <AdminEmptyState>{t("admin.overview.noUsers")}</AdminEmptyState>
        </div>
      ) : (
        <ul className="divide-y divide-gray-200/70 overflow-hidden rounded-b-2xl border-t border-gray-200/70">
          {items.map((person) => (
            <li key={person.id}>
              <Link to={`/admin/users/${person.id}`} className={LIST_ROW_LINK}>
                <img
                  src={person.avatar_url || AVATAR.fallback}
                  alt=""
                  className="h-9 w-9 shrink-0 rounded-full border border-gray-200 object-cover"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-gray-900">
                    {person.name}
                  </span>
                  {person.district && (
                    <span className={`block truncate ${ADMIN_HELPER_TEXT}`}>{person.district}</span>
                  )}
                </span>
                <span className={`shrink-0 ${ADMIN_HELPER_TEXT}`}>
                  {fillTemplate(t("admin.overview.joined"), {
                    date: formatShortDate(person.created_at) ?? "—",
                  })}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </AdminPanel>
  );
}
