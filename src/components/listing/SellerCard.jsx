import { CalendarDays, MapPin } from "lucide-react";
import { useI18n } from "@/i18n/languageContext";
import { AVATAR } from "@/constants/profile";
import { formatMonthYear } from "@/lib/format";

/**
 * The listing's seller (FE-2.1.2), from the API's public `seller`
 * (`name`, `avatar_url`, `district`, `member_since`). `title` defaults to "Seller"
 * (pass e.g. "Farmer"). `children` is the slot for the contact button or owner actions;
 * `action` is a small right-aligned control under the seller (the Block / Unblock user button, FE-5.5).
 */
export default function SellerCard({ seller, title, children, action }) {
  const { t, lang } = useI18n();
  if (!seller) return null;

  const memberSince = formatMonthYear(seller.member_since, lang);

  return (
    <section className="rounded-xl border border-gray-200 bg-surface p-4 shadow-sm">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
        {title ?? t("listing.seller")}
      </h2>

      <div className="flex items-center gap-3">
        <img
          src={seller.avatar_url || AVATAR.fallback}
          alt=""
          className="h-14 w-14 shrink-0 rounded-full border border-gray-200 object-cover"
        />
        <div className="min-w-0">
          <p className="truncate font-semibold text-gray-900">{seller.name}</p>
          {seller.district && (
            <p className="flex items-center gap-1.5 text-sm text-gray-600">
              <MapPin className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
              {seller.district}
            </p>
          )}
          {memberSince && (
            <p className="flex items-center gap-1.5 text-sm text-gray-600">
              <CalendarDays className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
              {t("listing.memberSince")} {memberSince}
            </p>
          )}
        </div>
      </div>

      {children && <div className="mt-4">{children}</div>}
      {action && <div className="mt-3 flex justify-end">{action}</div>}
    </section>
  );
}
