import { Newspaper, Sprout, Tractor } from "lucide-react";
import { BLOG_CATEGORIES } from "@/constants/blog";
import { EQUIPMENT_CATEGORIES } from "@/constants/equipment";
import { PRODUCE_CATEGORIES } from "@/constants/produce";
import {
  deleteAdminBlog,
  deleteAdminEquipment,
  deleteAdminProduce,
  getAdminBlog,
  getAdminEquipment,
  getAdminProduces,
} from "./api";

/*
 * Shared admin content configuration (FE-9.6, plan §3.9, decision UI20). One entry per content
 * kind (produce, equipment, blog): the list + delete API wrappers, the category list from
 * src/constants/ (mirroring the backend enums), the public page path and the `admin.content.*`
 * translation keys used by the shared list page, rows and delete dialog.
 */

// Blog category chip tints built from the existing admin tokens (.dark overrides apply).
// The colours follow the public blog badges: market sky, tips green, policy purple,
// weather amber, disease red.
const BLOG_CATEGORY_CHIP_CLASSES = {
  "Market Update": "bg-sky-100 text-sky-700 ring-sky-500/30",
  "Farming Tips": "bg-green-100 text-green-800 ring-green-600/25",
  "Policy Update": "bg-purple-100 text-purple-700 ring-purple-500/30",
  "Weather Update": "bg-harvest-100 text-harvest-700 ring-harvest-500/30",
  "Disease Alert": "bg-red-50 text-red-700 ring-red-600/25",
};
const BLOG_CATEGORY_CHIP_FALLBACK = "bg-gray-100 text-gray-700 ring-gray-300/60";

/** Colour classes for a blog category chip; unknown or missing → neutral grey. */
export function blogCategoryChipClass(category) {
  return Object.hasOwn(BLOG_CATEGORY_CHIP_CLASSES, category)
    ? BLOG_CATEGORY_CHIP_CLASSES[category]
    : BLOG_CATEGORY_CHIP_FALLBACK;
}

export const CONTENT_CONFIG = {
  produce: {
    fetchList: getAdminProduces,
    deleteItem: deleteAdminProduce,
    categories: PRODUCE_CATEGORIES,
    publicPath: (id) => `/produce/${id}`,
    placeholderIcon: Sprout,
    titleKey: "admin.content.produce.title",
    subtitleKey: "admin.content.produce.subtitle",
    panelTitleKey: "admin.content.produce.panelTitle",
    itemKey: "admin.content.produce.item",
    itemsKey: "admin.content.produce.items",
    searchPlaceholderKey: "admin.content.produce.searchPlaceholder",
    loadingKey: "admin.content.produce.loading",
    loadErrorKey: "admin.content.produce.loadError",
    emptyKey: "admin.content.produce.empty",
    detailsLabelKey: "admin.content.colDetails",
    deleteTitleKey: "admin.content.produce.deleteTitle",
    reasonPlaceholderKey: "admin.content.produce.reasonPlaceholder",
    deleteErrorKey: "admin.content.produce.deleteError",
  },
  equipment: {
    fetchList: getAdminEquipment,
    deleteItem: deleteAdminEquipment,
    categories: EQUIPMENT_CATEGORIES,
    publicPath: (id) => `/equipment/${id}`,
    placeholderIcon: Tractor,
    titleKey: "admin.content.equipment.title",
    subtitleKey: "admin.content.equipment.subtitle",
    panelTitleKey: "admin.content.equipment.panelTitle",
    itemKey: "admin.content.equipment.item",
    itemsKey: "admin.content.equipment.items",
    searchPlaceholderKey: "admin.content.equipment.searchPlaceholder",
    loadingKey: "admin.content.equipment.loading",
    loadErrorKey: "admin.content.equipment.loadError",
    emptyKey: "admin.content.equipment.empty",
    detailsLabelKey: "admin.content.colDetails",
    deleteTitleKey: "admin.content.equipment.deleteTitle",
    reasonPlaceholderKey: "admin.content.equipment.reasonPlaceholder",
    deleteErrorKey: "admin.content.equipment.deleteError",
  },
  blog: {
    fetchList: getAdminBlog,
    deleteItem: deleteAdminBlog,
    categories: BLOG_CATEGORIES,
    publicPath: (id) => `/blog/${id}`,
    placeholderIcon: Newspaper,
    titleKey: "admin.content.blog.title",
    subtitleKey: "admin.content.blog.subtitle",
    panelTitleKey: "admin.content.blog.panelTitle",
    itemKey: "admin.content.blog.item",
    itemsKey: "admin.content.blog.items",
    searchPlaceholderKey: "admin.content.blog.searchPlaceholder",
    loadingKey: "admin.content.blog.loading",
    loadErrorKey: "admin.content.blog.loadError",
    emptyKey: "admin.content.blog.empty",
    detailsLabelKey: "admin.content.colDescription",
    deleteTitleKey: "admin.content.blog.deleteTitle",
    reasonPlaceholderKey: "admin.content.blog.reasonPlaceholder",
    deleteErrorKey: "admin.content.blog.deleteError",
  },
};
