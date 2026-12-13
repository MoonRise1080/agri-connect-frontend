import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useI18n } from "@/i18n/languageContext";

/** "← Back to produce" above the page. */
export function BackLink({ to, label }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-green-700"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      {label}
    </Link>
  );
}

/**
 * Page body of a listing details page (FE-2.1.3, plan §2.2). Pages add Navbar and Footer.
 * Desktop: gallery on the left; header, specs, actions and seller on the right.
 * Mobile: everything stacked in that order. Description and similar listings go below.
 *
 * Slots: `back` ({ to, label }), `gallery`, `header` (title, badges, price),
 * `specs`, `actions` (owner Edit/Delete, or the contact button), `seller`,
 * `description` (plain text, line breaks kept), `similar`.
 */
export default function ListingDetailsLayout({ back, gallery, header, specs, actions, seller, description, similar }) {
  const { t } = useI18n();

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 lg:py-10">
      {back && (
        <div className="mb-4">
          <BackLink {...back} />
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="min-w-0">{gallery}</div>
        <div className="min-w-0 space-y-5">
          {header}
          {specs}
          {actions}
          {seller}
        </div>
      </div>

      <section className="mt-10">
        <h2 className="mb-3 text-lg font-semibold text-gray-900">{t("listing.description")}</h2>
        <div className="rounded-xl border border-gray-200 bg-surface p-5">
          <p className="whitespace-pre-line leading-relaxed text-gray-700">
            {description?.trim() || t("listing.noDescription")}
          </p>
        </div>
      </section>

      {similar && <div className="mt-12">{similar}</div>}
    </main>
  );
}
