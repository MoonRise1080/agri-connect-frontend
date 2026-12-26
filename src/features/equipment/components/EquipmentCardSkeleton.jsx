/**
 * Loading placeholder for an equipment card (FE-8.3, grid layout; FE-8.5 adds the list
 * layout; plan §3.8 / UI13): mirrors the card shell (rounded card, shadow, 4/3 photo
 * block) and the body bars for title, price, description, meta and button in p-5,
 * matching ProduceCardSkeleton.
 *
 * `layout = "list"` mirrors the horizontal list card from md up: media block on the left
 * (md:w-64 / lg:w-80) stretched to the row, body bars on the right, meta left / button
 * bar right capped at md:w-48 (~260px row silhouette). Below md it is the grid skeleton.
 */
export default function EquipmentCardSkeleton({ layout = "grid" }) {
  const isList = layout === "list";
  const bar = "animate-pulse rounded-lg bg-gray-200/70 motion-reduce:animate-none";

  return (
    <div
      aria-hidden="true"
      className={`overflow-hidden rounded-2xl border border-gray-300 bg-surface shadow-card${
        isList ? " flex flex-col md:flex-row" : ""
      }`}
    >
      <div
        className={`aspect-[4/3] animate-pulse rounded-t-2xl bg-gray-200/60 motion-reduce:animate-none${
          isList ? " md:aspect-auto md:w-64 md:shrink-0 md:self-stretch md:rounded-l-2xl md:rounded-tr-none lg:w-80" : ""
        }`}
      />
      <div className={`flex flex-col p-5${isList ? " flex-1 md:p-6" : ""}`}>
        <div className={`${bar} h-5 w-4/5${isList ? " md:w-1/2" : ""}`} />
        <div className={`${bar} mt-2 h-5 w-3/5${isList ? " md:w-2/5" : ""}`} />
        <div className={`${bar} mt-3 h-7 w-32`} />
        <div className={`${bar} mt-4 h-4 w-full`} />
        <div className={`${bar} mt-2 h-4 w-2/3`} />
        <div className="mt-auto pt-4">
          <div className={`border-t border-gray-200 pt-3.5${isList ? " md:flex md:items-end md:justify-between md:gap-6" : ""}`}>
            <div>
              <div className={`${bar} h-4 w-2/5`} />
              <div className={`${bar} mt-2 h-4 w-3/4`} />
            </div>
            <div className={`${bar} mt-4 h-10 w-full rounded-xl${isList ? " md:mt-0 md:w-48 md:shrink-0" : ""}`} />
          </div>
        </div>
      </div>
    </div>
  );
}
