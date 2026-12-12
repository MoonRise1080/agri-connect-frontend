// Must match app/Enums/Equipment*.php in the backend
// (also served by GET /api/meta/marketplace).
export const EQUIPMENT_CATEGORIES = ["tractor", "harvester", "tillage", "seeding", "irrigation"];

export const EQUIPMENT_TYPES = ["for rent", "for sale"];

export const EQUIPMENT_CONDITIONS = ["new", "like new", "used", "for parts"];

export const EQUIPMENT_CONDITION_COLORS = {
  new: "#16a34a",
  "like new": "#0ea5e9",
  used: "#f59e0b",
  "for parts": "#dc2626",
};
