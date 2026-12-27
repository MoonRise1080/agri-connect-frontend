/** Admin dashboard display helpers (FE-9.2). */

/** Counts with thousands separators (en-US); null / undefined / NaN → "0". */
export function formatCount(value) {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? Math.trunc(number).toLocaleString("en-US") : "0";
}

/** Fill "{name}" placeholders in an admin text template. */
export function fillTemplate(template, values) {
  return Object.entries(values).reduce(
    (text, [key, value]) => text.replaceAll(`{${key}}`, String(value)),
    String(template ?? "")
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-26" → "26 Dec" for compact chart ticks; other strings pass through. */
export function formatAxisDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value ?? ""));
  if (!match) return String(value ?? "");
  const month = MONTHS[Number(match[2]) - 1];
  return month ? `${Number(match[3])} ${month}` : String(value);
}

/** Sum of `count` across a stats series ([{ date, count }]); 0 for a missing series. */
export function seriesTotal(series) {
  if (!Array.isArray(series)) return 0;
  return series.reduce((sum, point) => sum + (Number(point?.count) || 0), 0);
}

/**
 * AI confidence as a whole percent (FE-9.3): the backend stores a 0..1 float, so
 * 0.92 → "92%". Null / undefined / empty / non-finite → "" (callers leave it out);
 * values outside 0..1 are clamped.
 */
export function formatConfidence(value) {
  if (value === null || value === undefined || value === "") return "";
  const number = Number(value);
  if (!Number.isFinite(number)) return "";
  const clamped = Math.min(1, Math.max(0, number));
  return `${Math.round(clamped * 100)}%`;
}
