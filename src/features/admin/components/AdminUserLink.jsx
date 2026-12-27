import { Link } from "react-router-dom";
import { AVATAR } from "@/constants/profile";
import { useI18n } from "@/i18n/languageContext";
import { ADMIN_FOCUS_RING, ADMIN_HELPER_TEXT } from "../ui";

const AVATAR_SIZES = {
  sm: "h-7 w-7",
  md: "h-9 w-9",
};

/**
 * Inline admin user link (FE-9.7): public user fields only (avatar, name, #id, district),
 * linking to /admin/users/:id. A missing user (null) renders the shared "Account unavailable"
 * fallback instead of a link. Every value is plain text, never HTML. For compact lists use
 * size="sm"; the default size matches the users list avatar (36px).
 */
export default function AdminUserLink({ user, size = "md" }) {
  const { t } = useI18n();

  if (!user) {
    return <span className="text-sm text-gray-600">{t("admin.common.accountUnavailable")}</span>;
  }

  const details = [`#${user.id}`, user.district].filter(Boolean).join(" · ");
  const avatarSize = Object.hasOwn(AVATAR_SIZES, size) ? AVATAR_SIZES[size] : AVATAR_SIZES.md;

  return (
    <Link
      to={`/admin/users/${user.id}`}
      className={`group inline-flex min-w-0 max-w-full items-center gap-2.5 rounded-lg ${ADMIN_FOCUS_RING}`}
    >
      <img
        src={user.avatar_url || AVATAR.fallback}
        alt=""
        className={`${avatarSize} shrink-0 rounded-full border border-gray-200 object-cover`}
      />
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold text-gray-900 group-hover:text-green-700 group-hover:underline">
          {user.name}
        </span>
        <span className={`block truncate ${ADMIN_HELPER_TEXT}`}>{details || "—"}</span>
      </span>
    </Link>
  );
}
