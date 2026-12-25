import { useNavigate } from "react-router-dom";
import { Calendar, Leaf, MapPin, Package, Sprout } from "lucide-react";
import { formatShortDate, formatTaka, toTitleCase } from "@/lib/format";
import { cardPhotoProps } from "@/lib/listingPhotos";
import { useI18n } from "@/i18n/languageContext";
import ContactSellerButton from "@/features/messaging/components/ContactSellerButton";
import ListingOwnerActions from "@/components/listing/ListingOwnerActions";
import { categoryChipClass } from "../categoryTheme";
import { ListProduceDialog } from "./ListProduceDialog";
import { deleteProduce } from "../api";

/**
 * Produce in the market grid, the market list view and "Similar produce" (redesigned in
 * FE-7.4, plan §3.7 / UI1; list layout in FE-7.6 / UI2): plain <article> card on the surface
 * with a 4/3 photo, category tint chip + Organic pill over the photo, display-font title /
 * price, 2-line description and a hairline footer with location, availability and harvest
 * date. The whole card opens the details page; "Contact farmer" (ContactSellerButton,
 * marketCard variant) opens the phone / chat menu; on your own listings Edit and Delete take
 * its place. `onSaved(listing)` / `onDeleted()` let the list update.
 *
 * `layout = "grid" | "list"` (default "grid", used by "Similar produce"): in list mode the
 * card is horizontal from md (768px+) — media on the left (md:w-64 lg:w-80, stretched to the
 * row), body on the right, title + price in one row (price right-aligned), footer split
 * meta left / action right (buyer CTA capped at md:w-48; owner Edit/Delete size to their
 * content, owner decision 2026-12-25). Below md it is the same vertical card.
 */
export default function ProduceCard({ produce, onSaved, onDeleted, layout = "grid" }) {
  const navigate = useNavigate();
  const { t } = useI18n();
  const isList = layout === "list";
  const openDetails = () => navigate(`/produce/${produce.id}`);
  const categoryDisplayName = toTitleCase(produce.category);
  const imageUrl = produce.image_urls?.[0];
  const harvested = formatShortDate(produce.harvest_date);
  // "{count} {unit} available" -> "kg available" beside the bold number
  const availability = t("produce.availability").replace("{count}", "").replace("{unit}", produce.unit).trim();

  return (
    <article
      onClick={openDetails}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          openDetails();
        }
      }}
      role="link"
      tabIndex={0}
      aria-label={produce.title}
      className={`group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-gray-300 bg-surface shadow-card transition-[box-shadow,transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-green-600/60 hover:shadow-card-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 motion-reduce:transition-none motion-reduce:hover:translate-y-0${
        isList ? " md:flex-row" : ""
      }`}
    >
      <div
        className={`relative aspect-[4/3] overflow-hidden rounded-t-2xl bg-gray-100${
          isList ? " md:aspect-auto md:w-64 md:shrink-0 md:self-stretch md:rounded-l-2xl md:rounded-tr-none lg:w-80" : ""
        }`}
      >
        {imageUrl ? (
          <img
            {...cardPhotoProps(imageUrl)}
            alt={produce.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        ) : (
          <div
            role="img"
            aria-label={t("produce.noImage")}
            className="flex h-full w-full items-center justify-center bg-leaf-100 text-leaf-700"
          >
            <Sprout className="h-10 w-10" aria-hidden="true" />
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset backdrop-blur-sm ${categoryChipClass(produce.category)}`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" aria-hidden="true" />
            {categoryDisplayName}
          </span>
          {produce.isOrganic && (
            <span className="inline-flex items-center gap-1 rounded-full bg-green-600/95 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm backdrop-blur-sm">
              <Leaf className="h-3 w-3" aria-hidden="true" />
              Organic
            </span>
          )}
        </div>
      </div>

      <div className={`flex flex-1 flex-col p-5${isList ? " md:p-6" : ""}`}>
        <div className={isList ? "md:flex md:items-start md:justify-between md:gap-8" : undefined}>
          <div className={isList ? "min-w-0 flex-1" : undefined}>
            <h3 className="line-clamp-2 min-h-[2.6em] font-display text-[19px] font-semibold leading-snug tracking-[-0.01em] text-gray-900">
              {produce.title}
            </h3>
          </div>

          <div className={isList ? "md:shrink-0 md:text-right" : undefined}>
            <div className="mt-1.5 flex flex-wrap items-baseline gap-x-1.5">
              <span className="font-display text-[26px] font-bold leading-none tracking-[-0.02em] tabular-nums text-gray-900">
                Tk {formatTaka(produce.price)}
              </span>
              <span className="font-prose text-sm font-medium text-gray-600">
                {t("produce.perUnit").replace("{unit}", produce.unit)}
              </span>
            </div>
          </div>
        </div>

        <p className="mt-3 line-clamp-2 min-h-12 text-sm leading-6 text-gray-600">{produce.description}</p>

        <div className="mt-auto pt-4">
          <div className={`border-t border-gray-200 pt-3.5${isList ? " md:flex md:items-end md:justify-between md:gap-6" : ""}`}>
            <div>
              <div className="flex items-center gap-1.5 text-[13px] font-medium text-gray-700">
                <MapPin className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
                <span className="truncate">{produce.location}</span>
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-gray-600">
                <span className="inline-flex items-center gap-1.5">
                  <Package className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
                  <span>
                    <span className="font-semibold tabular-nums text-gray-800">{produce.available_units_left}</span>{" "}
                    {availability}
                  </span>
                </span>
                {harvested && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
                    {t("produce.harvestedOn").replace("{date}", harvested)}
                  </span>
                )}
              </div>
            </div>

            {/* List mode: buyer CTA capped at md:w-48 (so it isn't stretched across the row);
                owner Edit/Delete size to their content (owner decision, FE-7.6) and stay right-aligned. */}
            <div
              className={`mt-4${
                isList ? ` md:mt-0 md:shrink-0 ${produce.is_owner ? "md:w-auto" : "md:w-48"}` : ""
              }`}
            >
              {produce.is_owner ? (
                <ListingOwnerActions
                  variant="card"
                  listing={produce}
                  onDelete={() => deleteProduce(produce.id)}
                  onDeleted={onDeleted}
                  marketPath="/produce"
                  editDialog={ListProduceDialog}
                  onSaved={onSaved}
                />
              ) : (
                <ContactSellerButton listingType="produce" listing={produce} variant="marketCard" />
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
