// Category chip colours for the produce market (FE-7.2, plan §3.7 / decision UI1).
// Each entry is a light tint + text + ring class built from existing tokens in
// src/index.css; the .dark overrides there turn them into dark tints and light text
// automatically, so no dark: classes are needed. Must cover every PRODUCE_CATEGORIES
// entry (src/constants/produce.js).
export const CATEGORY_CHIP_CLASSES = {
  fruits: "bg-harvest-100 text-harvest-700 ring-harvest-500/30",
  vegetables: "bg-leaf-100 text-leaf-700 ring-leaf-400/40",
  grains: "bg-soil-100 text-soil-700 ring-soil-500/30",
  herbs: "bg-green-100 text-green-800 ring-green-600/25",
  dairy: "bg-sky-100 text-sky-700 ring-sky-500/30",
  meat: "bg-red-50 text-red-700 ring-red-600/25",
};

/** Neutral grey for an unknown or missing category. */
export const CATEGORY_CHIP_FALLBACK = "bg-gray-100 text-gray-700 ring-gray-300/60";

/** Colour classes for a produce category's chip; unknown or missing -> neutral fallback. */
export function categoryChipClass(category) {
  return Object.hasOwn(CATEGORY_CHIP_CLASSES, category)
    ? CATEGORY_CHIP_CLASSES[category]
    : CATEGORY_CHIP_FALLBACK;
}
