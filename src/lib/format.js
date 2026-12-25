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

/**
 * A short time for chat lists: "15:40" today, "Yesterday", the weekday within a week, else
 * "3 Dec" (this year) or "3 Dec 2025". Bangla when lang is "bn"; null for no date.
 */
export function formatChatTime(value, lang = "en", now = new Date()) {
  if (!value) return null;
  const date = new Date(value);
  const locale = lang === "bn" ? "bn-BD" : "en-GB";
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(now) - startOfDay(date)) / 86400000);
  if (days <= 0) return date.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
  if (days === 1) return lang === "bn" ? "গতকাল" : "Yesterday";
  if (days < 7) return date.toLocaleDateString(locale, { weekday: "short" });
  return date.toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    ...(date.getFullYear() !== now.getFullYear() && { year: "numeric" }),
  });
}

/** "15:40" (or Bangla digits when lang is "bn"); null for no date. */
export function formatTime(value, lang = "en") {
  if (!value) return null;
  return new Date(value).toLocaleTimeString(lang === "bn" ? "bn-BD" : "en-GB", { hour: "2-digit", minute: "2-digit" });
}

/**
 * The day for a date line in a chat: "Today", "Yesterday", else "Monday, 3 December" (year added
 * for other years). Bangla when lang is "bn"; null for no date.
 */
export function formatChatDay(value, lang = "en", now = new Date()) {
  if (!value) return null;
  const date = new Date(value);
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(now) - startOfDay(date)) / 86400000);
  if (days === 0) return lang === "bn" ? "আজ" : "Today";
  if (days === 1) return lang === "bn" ? "গতকাল" : "Yesterday";
  return date.toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    ...(date.getFullYear() !== now.getFullYear() && { year: "numeric" }),
  });
}

const takaFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

/**
 * A taka price without trailing zeros (FE-7.2): "100.00" -> "100", "12.50" -> "12.5",
 * "12500" -> "12,500", at most two decimals. Non-numeric values pass through as a string;
 * null / undefined / "" -> "".
 */
export function formatTaka(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? takaFormat.format(value) : String(value);
  }
  if (typeof value === "string" && value.trim() !== "") {
    const number = Number(value);
    return Number.isFinite(number) ? takaFormat.format(number) : value;
  }
  return value === null || value === undefined ? "" : String(value);
}

/**
 * A short calendar date (FE-7.2): "3 Nov 2026" (en-GB, numeric day, short month, year);
 * null for a missing or invalid date.
 */
export function formatShortDate(value) {
  if (value === null || value === undefined || value === "") return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
