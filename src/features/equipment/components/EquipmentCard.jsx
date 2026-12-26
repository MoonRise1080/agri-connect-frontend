import { useNavigate } from "react-router-dom";
import { Calendar, MapPin, Tag, Tractor } from "lucide-react";
import { EQUIPMENT_CONDITION_COLORS } from "@/constants/equipment";
import { formatShortDate, formatTaka, toTitleCase } from "@/lib/format";
import { cardPhotoProps } from "@/lib/listingPhotos";
import { useI18n } from "@/i18n/languageContext";
import ContactSellerButton from "@/features/messaging/components/ContactSellerButton";
import ListingOwnerActions from "@/components/listing/ListingOwnerActions";
import { categoryChipClass } from "../categoryTheme";
import { ListEquipmentDialog } from "./ListEquipmentDialog";
import { deleteEquipment } from "../api";

/**
 * Equipment in the market grid, the market list view and "Similar equipment"
 * (redesigned in FE-8.3, list layout in FE-8.5; plan §3.8 / UI13): plain <article>
 * card on the surface, matching ProduceCard. The 4/3 photo carries a tinted category
 * chip (left) and the solid condition pill (right), with a Tractor placeholder when
 * there are no photos. Body: display-font title and price (`Tk {formatTaka(price)}`,
 * no rent period yet — FQ3), 2-line description and a hairline footer with location,
 * `Manufactured {date}` (omitted when missing/invalid) and the type ("For Rent" /
 * "For Sale"). The whole card opens the details page; buyers get the solid green
 * `marketCard` Contact seller button, owners Edit / Delete. `onSaved(listing)` /
 * `onDeleted()` let the list update.
 *
 * `layout = "grid" | "list"` (default "grid", used by "Similar equipment"): in list
 * mode the card is horizontal from md (768px+) — media on the left (md:w-64 lg:w-80,
 * stretched to the row), body on the right, title + price in one row (price
 * right-aligned), footer split meta left / action right (buyer CTA capped at md:w-48;
 * owner Edit/Delete size to their content with md:w-auto). Below md it is the same
 * vertical card.
 */
export default function EquipmentCard({ equipment, onSaved, onDeleted, layout = "grid" }) {
  const navigate = useNavigate();
  const { t } = useI18n();
  const isList = layout === "list";
  const openDetails = () => navigate(`/equipment/${equipment.id}`);
  const categoryDisplayName = toTitleCase(equipment.category);
  const conditionLabel = toTitleCase(equipment.condition);
  const typeLabel = toTitleCase(equipment.type);
  const imageUrl = equipment.image_urls?.[0];
  const manufactured = formatShortDate(equipment.manufacturing_date);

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
      aria-label={equipment.title}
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
            alt={equipment.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        ) : (
          <div
            role="img"
            aria-label={t("equipment.noImage")}
            className="flex h-full w-full items-center justify-center bg-soil-100 text-soil-700"
          >
            <Tractor className="h-10 w-10" aria-hidden="true" />
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset backdrop-blur-sm ${categoryChipClass(equipment.category)}`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" aria-hidden="true" />
            {categoryDisplayName}
          </span>
          <span
            className="inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm backdrop-blur-sm"
            style={{ backgroundColor: EQUIPMENT_CONDITION_COLORS[equipment.condition] ?? "#6b7280" }}
          >
            {conditionLabel}
          </span>
        </div>
      </div>

      <div className={`flex flex-1 flex-col p-5${isList ? " md:p-6" : ""}`}>
        <div className={isList ? "md:flex md:items-start md:justify-between md:gap-8" : undefined}>
          <div className={isList ? "min-w-0 flex-1" : undefined}>
            <h3 className="line-clamp-2 min-h-[2.6em] font-display text-[19px] font-semibold leading-snug tracking-[-0.01em] text-gray-900">
              {equipment.title}
            </h3>
          </div>

          <div className={isList ? "md:shrink-0 md:text-right" : undefined}>
            <div className="mt-1.5 flex flex-wrap items-baseline gap-x-1.5">
              <span className="font-display text-[26px] font-bold leading-none tracking-[-0.02em] tabular-nums text-gray-900">
                Tk {formatTaka(equipment.price)}
              </span>
            </div>
          </div>
        </div>

        <p className="mt-3 line-clamp-2 min-h-12 text-sm leading-6 text-gray-600">{equipment.description}</p>

        <div className="mt-auto pt-4">
          <div className={`border-t border-gray-200 pt-3.5${isList ? " md:flex md:items-end md:justify-between md:gap-6" : ""}`}>
            <div>
              <div className="flex items-center gap-1.5 text-[13px] font-medium text-gray-700">
                <MapPin className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
                <span className="truncate">{equipment.location}</span>
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-gray-600">
                {manufactured && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
                    {t("equipment.manufacturedOn").replace("{date}", manufactured)}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <Tag className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
                  {typeLabel}
                </span>
              </div>
            </div>

            {/* List mode: buyer CTA capped at md:w-48 (so it isn't stretched across the row);
                owner Edit/Delete size to their content and stay right-aligned. */}
            <div
              className={`mt-4${
                isList ? ` md:mt-0 md:shrink-0 ${equipment.is_owner ? "md:w-auto" : "md:w-48"}` : ""
              }`}
            >
              {equipment.is_owner ? (
                <ListingOwnerActions
                  variant="card"
                  listing={equipment}
                  onDelete={() => deleteEquipment(equipment.id)}
                  onDeleted={onDeleted}
                  marketPath="/equipment"
                  editDialog={ListEquipmentDialog}
                  onSaved={onSaved}
                />
              ) : (
                <ContactSellerButton listingType="equipment" listing={equipment} variant="marketCard" />
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
