import { describe, expect, it } from "vitest";
import { BLOG_CATEGORIES } from "@/constants/blog";
import { EQUIPMENT_CATEGORIES } from "@/constants/equipment";
import { PRODUCE_CATEGORIES } from "@/constants/produce";
import { CONTENT_CONFIG, blogCategoryChipClass } from "@/features/admin/content";

// FE-9.6.2 (UI20): content constants mirror the backend enums, and the shared admin content
// config maps each kind (produce, equipment, blog) to its categories, public page, and API.
describe("FE-9.6 admin content config", () => {
  it("mirrors App\\Enums\\BlogCategory in BLOG_CATEGORIES", () => {
    expect(BLOG_CATEGORIES).toEqual([
      "Market Update",
      "Farming Tips",
      "Policy Update",
      "Weather Update",
      "Disease Alert",
    ]);
  });

  it("maps each content kind to its categories, public page and API wrappers", () => {
    expect(Object.keys(CONTENT_CONFIG).sort()).toEqual(["blog", "equipment", "produce"]);
    expect(CONTENT_CONFIG.produce.categories).toBe(PRODUCE_CATEGORIES);
    expect(CONTENT_CONFIG.equipment.categories).toBe(EQUIPMENT_CATEGORIES);
    expect(CONTENT_CONFIG.blog.categories).toBe(BLOG_CATEGORIES);
    expect(CONTENT_CONFIG.produce.publicPath(12)).toBe("/produce/12");
    expect(CONTENT_CONFIG.equipment.publicPath(204)).toBe("/equipment/204");
    expect(CONTENT_CONFIG.blog.publicPath(31)).toBe("/blog/31");
    for (const kind of ["produce", "equipment", "blog"]) {
      expect(typeof CONTENT_CONFIG[kind].fetchList, kind).toBe("function");
      expect(typeof CONTENT_CONFIG[kind].deleteItem, kind).toBe("function");
    }
  });

  it("gives every blog category its own chip tone and falls back to grey for unknown ones", () => {
    const tones = BLOG_CATEGORIES.map((category) => blogCategoryChipClass(category));
    expect(new Set(tones).size).toBe(BLOG_CATEGORIES.length);
    for (const tone of tones) expect(tone).toContain("bg-");
    expect(blogCategoryChipClass("Nope")).toBe(blogCategoryChipClass(null));
    expect(blogCategoryChipClass(null)).toContain("bg-gray-100");
  });
});
