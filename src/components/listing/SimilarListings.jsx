import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/languageContext";

/**
 * "Similar listings" under a details page (FE-2.1.4). Backend BE-2.2 returns up to 6.
 * `load(listingId)` → promise of an array (the feature's api.js); `renderItem(listing, { onSaved, onDeleted })`
 * → a card (ProduceCard / EquipmentCard; the two callbacks keep the list right after the owner edits or
 * deletes one from its card). Loads again when `listingId` changes.
 * Shows placeholders while loading; shows nothing when there are none or the request
 * fails (it's extra information, so the page doesn't show an error for it).
 */
export default function SimilarListings({ listingId, load, renderItem, title }) {
  const { t } = useI18n();
  // `for` remembers which listing the items belong to, so a new id shows placeholders again
  const [state, setState] = useState({ for: null, items: [] });

  useEffect(() => {
    let active = true;
    load(listingId)
      .then((items) => active && setState({ for: listingId, items: Array.isArray(items) ? items : [] }))
      .catch(() => active && setState({ for: listingId, items: [] }));
    return () => {
      active = false;
    };
  }, [listingId, load]);

  const loading = state.for !== listingId;
  const onSaved = (listing) =>
    setState((prev) => ({ ...prev, items: prev.items.map((item) => (item.id === listing.id ? listing : item)) }));
  const onDeleted = (id) => setState((prev) => ({ ...prev, items: prev.items.filter((item) => item.id !== id) }));
  if (!loading && state.items.length === 0) return null;

  return (
    <section aria-busy={loading}>
      <h2 className="mb-4 text-lg font-semibold text-gray-900">{title ?? t("listing.similar")}</h2>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {loading
          ? [0, 1, 2].map((i) => (
              <div key={i} className="h-80 rounded-lg bg-gray-100 animate-pulse motion-reduce:animate-none" />
            ))
          : state.items.map((listing) => (
              <div key={listing.id}>{renderItem(listing, { onSaved, onDeleted: () => onDeleted(listing.id) })}</div>
            ))}
      </div>
    </section>
  );
}
