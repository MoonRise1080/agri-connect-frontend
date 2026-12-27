import { useI18n } from "@/i18n/languageContext";
import { userRoleLabel } from "../labels";

// Existing token tints only; admin stands out, user stays quiet, unknown falls back to gray.
const TONES = {
  admin: "bg-green-50 text-green-800",
  user: "bg-gray-100 text-gray-700",
};
const FALLBACK = "bg-gray-100 text-gray-700";

/** Role badge for admin user rows and detail pages (FE-9.5): User or Admin. */
export default function UserRoleBadge({ role }) {
  const { t } = useI18n();
  const known = typeof role === "string" && Object.hasOwn(TONES, role);
  const label = userRoleLabel(role, t);

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        known ? TONES[role] : FALLBACK
      }`}
    >
      {label || "—"}
    </span>
  );
}
