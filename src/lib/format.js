/** "like new" -> "Like New" */
export function toTitleCase(value = "") {
  return value.replace(/\b\w/g, (char) => char.toUpperCase());
}

/** "December 2025" (or Bangla month and digits when lang is "bn"); null for no date. */
export function formatMonthYear(value, lang = "en") {
  if (!value) return null;
  return new Date(value).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", {
    month: "long",
    year: "numeric",
  });
}

/** "13 December 2026, 15:40" (or Bangla when lang is "bn"); null for no date. */
export function formatDateTime(value, lang = "en") {
  if (!value) return null;
  return new Date(value).toLocaleString(lang === "bn" ? "bn-BD" : "en-GB", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** "13 December 2026" (or Bangla when lang is "bn"); null for no date. */
export function formatLongDate(value, lang = "en") {
  if (!value) return null;
  return new Date(value).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
