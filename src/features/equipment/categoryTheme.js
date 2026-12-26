// Category chip colours for the equipment market (FE-8.1, plan §3.8 / decision UI12).
// Each entry is a light tint + text + ring class built from existing tokens in
// src/index.css; the .dark overrides there turn them into dark tints and light text
// automatically, so no dark: classes are needed. Must cover every EQUIPMENT_CATEGORIES
// entry (src/constants/equipment.js).
export const EQUIPMENT_CATEGORY_CHIP_CLASSES = {
  tractor: "bg-harvest-100 text-harvest-700 ring-harvest-500/30",
  harvester: "bg-soil-100 text-soil-700 ring-soil-500/30",
  tillage: "bg-purple-100 text-purple-700 ring-purple-500/30",
  seeding: "bg-leaf-100 text-leaf-700 ring-leaf-400/40",
  irrigation: "bg-sky-100 text-sky-700 ring-sky-500/30",
};

/** Neutral grey for an unknown or missing category. */
export const EQUIPMENT_CATEGORY_CHIP_FALLBACK = "bg-gray-100 text-gray-700 ring-gray-300/60";

/** Colour classes for an equipment category's chip; unknown or missing -> neutral fallback. */
export function categoryChipClass(category) {
  return Object.hasOwn(EQUIPMENT_CATEGORY_CHIP_CLASSES, category)
    ? EQUIPMENT_CATEGORY_CHIP_CLASSES[category]
    : EQUIPMENT_CATEGORY_CHIP_FALLBACK;
}
