import { describe, expect, it } from "vitest";
import { PRODUCE_CATEGORIES } from "@/constants/produce";
import {
  CATEGORY_CHIP_CLASSES,
  CATEGORY_CHIP_FALLBACK,
  categoryChipClass,
} from "@/features/produce/categoryTheme";

// FE-7.2 (plan §3.7 / UI1): category chip tints use existing tokens only; the .dark
// overrides in src/index.css turn them into dark tints / light text automatically.
const EXPECTED = {
  fruits: "bg-harvest-100 text-harvest-700 ring-harvest-500/30",
  vegetables: "bg-leaf-100 text-leaf-700 ring-leaf-400/40",
  herbs: "bg-green-100 text-green-800 ring-green-600/25",
  grains: "bg-soil-100 text-soil-700 ring-soil-500/30",
  dairy: "bg-sky-100 text-sky-700 ring-sky-500/30",
  meat: "bg-red-50 text-red-700 ring-red-600/25",
};

const FALLBACK = "bg-gray-100 text-gray-700 ring-gray-300/60";

describe("FE-7.2 category chip theme", () => {
  it("maps every PRODUCE_CATEGORIES entry to its tint, text and ring classes", () => {
    expect(Object.keys(CATEGORY_CHIP_CLASSES).sort()).toEqual([...PRODUCE_CATEGORIES].sort());
    for (const [category, classes] of Object.entries(EXPECTED)) {
      expect(categoryChipClass(category), category).toBe(classes);
    }
  });

  it("gives every produce category the three chip colour classes", () => {
    for (const category of PRODUCE_CATEGORIES) {
      expect(categoryChipClass(category), category).toMatch(/^bg-\S+ text-\S+ ring-\S+$/);
    }
  });

  it("falls back to neutral grey for unknown, missing or inherited keys", () => {
    expect(CATEGORY_CHIP_FALLBACK).toBe(FALLBACK);
    expect(categoryChipClass("unknown")).toBe(FALLBACK);
    expect(categoryChipClass("")).toBe(FALLBACK);
    expect(categoryChipClass(undefined)).toBe(FALLBACK);
    expect(categoryChipClass(null)).toBe(FALLBACK);
    expect(categoryChipClass("toString")).toBe(FALLBACK);
  });
});
