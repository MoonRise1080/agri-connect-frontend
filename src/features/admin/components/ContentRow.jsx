import { ExternalLink, Trash2 } from "lucide-react";
import { AVATAR } from "@/constants/profile";
import { useI18n } from "@/i18n/languageContext";
import { formatShortDate, formatTaka, formatTime, toTitleCase } from "@/lib/format";
import { thumbnailPhotoProps } from "@/lib/listingPhotos";
import { categoryChipClass as produceCategoryChipClass } from "@/features/produce/categoryTheme";
import { categoryChipClass as equipmentCategoryChipClass } from "@/features/equipment/categoryTheme";
import { CONTENT_CONFIG, blogCategoryChipClass } from "../content";
import { fillTemplate, formatCount } from "../format";
import {
  ADMIN_DANGER_OUTLINE_BUTTON,
  ADMIN_HELPER_TEXT,
  ADMIN_SECONDARY_BUTTON,
} from "../ui";

// Desktop row columns: Item, Owner, Category, Details / Description, Posted, Actions.
// Shared with the column-header strip in ContentListPage so both stay aligned.
export const CONTENT_ROW_COLUMNS_XL =
  "xl:grid-cols-[minmax(0,2.2fr)_minmax(0,1.45fr)_minmax(0,0.95fr)_minmax(0,1.9fr)_minmax(0,0.95fr)_auto]";
const ROW_GRID = `grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-3 ${CONTENT_ROW_COLUMNS_XL} xl:items-center`;

function Cell({ label, children }) {
  return (
    <div className="min-w-0">
      {label && <span className={`mb-1 block xl:hidden ${ADMIN_HELPER_TEXT}`}>{label}</span>}
      {children}
    </div>
  );
}

/** 56px thumbnail through the listing photo helper (small Cloudinary copy); quiet icon otherwise. */
function ContentThumbnail({ kind, item }) {
  const { t } = useI18n();
  const config = CONTENT_CONFIG[kind];
  const url =
    kind === "blog"
      ? item.image_url
      : Array.isArray(item.image_urls)
        ? item.image_urls[0]
        : null;

  if (typeof url === "string" && url !== "") {
    return (
      <img
        {...thumbnailPhotoProps(url)}
        alt=""
        className="h-14 w-14 shrink-0 rounded-xl border border-gray-200 bg-gray-50 object-cover"
      />
    );
  }

  const PlaceholderIcon = config.placeholderIcon;
  return (
    <span
      role="img"
      aria-label={t("admin.content.noImage")}
      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 text-gray-500"
    >
      <PlaceholderIcon className="h-5 w-5" aria-hidden="true" />
    </span>
  );
}

/** Category pill: the market chip tones for produce/equipment, blog tones for blog posts. */
function CategoryChip({ kind, category }) {
  const tone =
    kind === "produce"
      ? produceCategoryChipClass(category)
      : kind === "equipment"
        ? equipmentCategoryChipClass(category)
        : blogCategoryChipClass(category);

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${tone}`}
    >
      {category ? toTitleCase(String(category)) : "—"}
    </span>
  );
}

function DetailsLine({ children, className = "" }) {
  return <p className={`${ADMIN_HELPER_TEXT} ${className}`}>{children}</p>;
}

/** Produce key fields: price per unit, stock left, location and harvest date. */
function ProduceDetails({ item, t }) {
  const price = formatTaka(item.price);
  const available = item.unit
    ? fillTemplate(t("admin.content.available"), {
        count: formatCount(item.available_units_left),
        unit: item.unit,
      })
    : fillTemplate(t("admin.content.availableNoUnit"), {
        count: formatCount(item.available_units_left),
      });
  const harvestDate = formatShortDate(item.harvest_date);

  return (
    <div className="min-w-0 space-y-0.5">
      <p className="text-sm font-semibold text-gray-900 tabular-nums">
        {price !== "" ? (
          <>
            {`Tk ${price}`}
            {item.unit && <span className="font-normal text-gray-600"> / {item.unit}</span>}
          </>
        ) : (
          "—"
        )}
      </p>
      <DetailsLine>{available}</DetailsLine>
      <DetailsLine>{item.location || "—"}</DetailsLine>
      {harvestDate && (
        <DetailsLine>{fillTemplate(t("admin.content.harvested"), { date: harvestDate })}</DetailsLine>
      )}
    </div>
  );
}

/** Equipment key fields: price, location and manufacturing date (type/condition sit under the category). */
function EquipmentDetails({ item, t }) {
  const price = formatTaka(item.price);
  const manufactured = formatShortDate(item.manufacturing_date);

  return (
    <div className="min-w-0 space-y-0.5">
      <p className="text-sm font-semibold text-gray-900 tabular-nums">
        {price !== "" ? `Tk ${price}` : "—"}
      </p>
      <DetailsLine>{item.location || "—"}</DetailsLine>
      {manufactured && (
        <DetailsLine>
          {fillTemplate(t("admin.content.manufactured"), { date: manufactured })}
        </DetailsLine>
      )}
    </div>
  );
}

/**
 * One content row on /admin/produce, /admin/equipment and /admin/blog (FE-9.6.2, UI20):
 * thumbnail + title + id, owner (public fields only), category chip (equipment also shows
 * type + condition), key details, posted date/time, a View link to the public page (new tab)
 * and the Delete button. Every value is plain text, never HTML.
 */
export default function ContentRow({ kind, item, onDelete }) {
  const { t } = useI18n();
  const config = CONTENT_CONFIG[kind];
  const owner = item.owner;
  const postedDate = formatShortDate(item.created_at);
  const postedTime = formatTime(item.created_at);
  const title = item.title || "—";

  return (
    <li className={`${ROW_GRID} px-5 py-4 sm:px-6`}>
      <div className="flex min-w-0 items-start gap-3">
        <ContentThumbnail kind={kind} item={item} />
        <div className="min-w-0">
          <p className="line-clamp-2 break-words text-sm font-semibold leading-snug text-gray-900">
            {title}
          </p>
          <p className={`mt-1 tabular-nums ${ADMIN_HELPER_TEXT}`}>#{item.id}</p>
        </div>
      </div>

      <Cell label={t("admin.content.colOwner")}>
        {owner ? (
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src={owner.avatar_url || AVATAR.fallback}
              alt=""
              className="h-7 w-7 shrink-0 rounded-full border border-gray-200 object-cover"
            />
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-gray-900">
                {owner.name}
              </span>
              {owner.district && (
                <span className={`block truncate ${ADMIN_HELPER_TEXT}`}>{owner.district}</span>
              )}
            </span>
          </div>
        ) : (
          <span className="text-sm text-gray-600">{t("admin.content.ownerUnavailable")}</span>
        )}
      </Cell>

      <Cell label={t("admin.content.colCategory")}>
        <CategoryChip kind={kind} category={item.category} />
        {kind === "equipment" && (
          <span className="mt-1.5 block space-y-0.5">
            {item.type && (
              <span className={`block ${ADMIN_HELPER_TEXT}`}>{toTitleCase(String(item.type))}</span>
            )}
            {item.condition && (
              <span className={`block ${ADMIN_HELPER_TEXT}`}>
                {toTitleCase(String(item.condition))}
              </span>
            )}
          </span>
        )}
      </Cell>

      <Cell label={t(config.detailsLabelKey)}>
        {kind === "produce" && <ProduceDetails item={item} t={t} />}
        {kind === "equipment" && <EquipmentDetails item={item} t={t} />}
        {kind === "blog" && (
          <p className="line-clamp-2 break-words text-sm leading-5 text-gray-700">
            {item.description || "—"}
          </p>
        )}
      </Cell>

      <Cell label={t("admin.content.colPosted")}>
        <time dateTime={item.created_at ?? undefined} className="block tabular-nums">
          <span className="block text-sm text-gray-900">{postedDate ?? "—"}</span>
          {postedTime && <span className={`block ${ADMIN_HELPER_TEXT}`}>{postedTime}</span>}
        </time>
      </Cell>

      <div className="flex min-w-0 flex-wrap items-center gap-2 xl:justify-end">
        <a
          href={config.publicPath(item.id)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={fillTemplate(t("admin.content.viewLabel"), { title })}
          className={ADMIN_SECONDARY_BUTTON}
        >
          <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
          {t("admin.content.view")}
        </a>
        <button
          type="button"
          onClick={() => onDelete(item)}
          aria-label={fillTemplate(t("admin.content.deleteLabel"), { title })}
          className={ADMIN_DANGER_OUTLINE_BUTTON}
        >
          <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          {t("admin.content.delete")}
        </button>
      </div>
    </li>
  );
}
