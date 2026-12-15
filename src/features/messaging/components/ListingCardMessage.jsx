import { Link } from "react-router-dom";
import { ImageOff } from "lucide-react";
import { useI18n } from "@/i18n/languageContext";
import { thumbnailPhotoProps } from "@/lib/listingPhotos";

const PATHS = { produce: "/produce", equipment: "/equipment" };

/**
 * The listing a message is about (FE-3.5.5; E3, E22), above the message text. The API keeps a copy
 * of the listing as it was (`card.snapshot`), so it still shows after the listing changes.
 * Opens the listing; when it has been removed (`card.available === false`) it says so instead.
 */
export default function ListingCardMessage({ card }) {
  const { t } = useI18n();
  const snapshot = card.snapshot ?? {};
  const type = card.listing_type;
  const gone = card.available === false;
  const price = snapshot.price != null ? `Tk ${snapshot.price}` : null;

  const body = (
    <>
      {snapshot.image_url ? (
        <img {...thumbnailPhotoProps(snapshot.image_url)} alt="" className="h-14 w-14 shrink-0 rounded-md object-cover" />
      ) : (
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md bg-gray-100 text-gray-400">
          <ImageOff className="h-5 w-5" aria-hidden="true" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-medium uppercase tracking-wide text-gray-500">
          {t(type === "equipment" ? "messages.cardEquipment" : "messages.cardProduce")}
        </span>
        <span className="block truncate font-semibold text-gray-900">{snapshot.title}</span>
        {gone ? (
          <span className="block text-sm text-gray-500">{t("messages.cardGone")}</span>
        ) : (
          price && (
            <span className="block text-sm text-gray-700">
              {price}
              {snapshot.unit && <span className="text-gray-500"> {t("messages.cardPer").replace("{unit}", snapshot.unit)}</span>}
            </span>
          )
        )}
      </span>
    </>
  );

  const box = "flex w-64 max-w-full items-center gap-3 rounded-lg border border-gray-200 bg-surface p-2 text-left";
  if (gone || !PATHS[type]) return <div className={`${box} opacity-75`}>{body}</div>;
  return (
    <Link to={`${PATHS[type]}/${card.listing_id}`} className={`${box} transition-colors hover:border-green-600`}>
      {body}
    </Link>
  );
}
