import { describe, expect, it } from "vitest";
import { EQUIPMENT_CATEGORIES } from "@/constants/equipment";
import {
  EQUIPMENT_CATEGORY_CHIP_CLASSES,
  EQUIPMENT_CATEGORY_CHIP_FALLBACK,
  categoryChipClass,
} from "@/features/equipment/categoryTheme";

// FE-8.1 (plan §3.8 / UI12): equipment category chip tints use existing tokens only; the
// .dark overrides in src/index.css turn them into dark tints / light text automatically.
const EXPECTED = {
  tractor: "bg-harvest-100 text-harvest-700 ring-harvest-500/30",
  harvester: "bg-soil-100 text-soil-700 ring-soil-500/30",
  tillage: "bg-purple-100 text-purple-700 ring-purple-500/30",
  seeding: "bg-leaf-100 text-leaf-700 ring-leaf-400/40",
  irrigation: "bg-sky-100 text-sky-700 ring-sky-500/30",
};

const FALLBACK = "bg-gray-100 text-gray-700 ring-gray-300/60";

describe("FE-8.1 equipment category chip theme", () => {
  it("maps every EQUIPMENT_CATEGORIES entry to its tint, text and ring classes", () => {
    expect(Object.keys(EQUIPMENT_CATEGORY_CHIP_CLASSES).sort()).toEqual([...EQUIPMENT_CATEGORIES].sort());
    for (const [category, classes] of Object.entries(EXPECTED)) {
      expect(categoryChipClass(category), category).toBe(classes);
    }
  });

  it("gives every equipment category the three chip colour classes", () => {
    for (const category of EQUIPMENT_CATEGORIES) {
      expect(categoryChipClass(category), category).toMatch(/^bg-\S+ text-\S+ ring-\S+$/);
    }
  });

  it("falls back to neutral grey for unknown, missing or inherited keys", () => {
    expect(EQUIPMENT_CATEGORY_CHIP_FALLBACK).toBe(FALLBACK);
    expect(categoryChipClass("unknown")).toBe(FALLBACK);
    expect(categoryChipClass("")).toBe(FALLBACK);
    expect(categoryChipClass(undefined)).toBe(FALLBACK);
    expect(categoryChipClass(null)).toBe(FALLBACK);
    expect(categoryChipClass("toString")).toBe(FALLBACK);
  });
});
