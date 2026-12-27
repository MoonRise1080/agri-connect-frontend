/** Shared Tailwind class fragments for the admin panel (Field Office, UI23; refined 2026-12-26). */

export const ADMIN_FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600/50";

/** White/dark surface card: rounded-2xl, 1px gray-200 (light #e5e7eb) border and a soft panel shadow. */
export const ADMIN_CARD =
  "rounded-2xl border border-gray-200 bg-surface shadow-lg";

/** Small helper/meta text: never below 13px, a touch darker than gray-500 (gray-600 in both modes). */
export const ADMIN_HELPER_SIZE = "text-[13px] leading-5";
export const ADMIN_HELPER_TEXT = `${ADMIN_HELPER_SIZE} text-gray-600`;

/** Small text link in a panel header ("Open reports", "All users", ...). */
export const PANEL_ACTION_LINK = `shrink-0 whitespace-nowrap rounded-lg px-2 py-1 text-sm font-semibold text-green-700 transition-colors hover:bg-green-50 ${ADMIN_FOCUS_RING}`;

/** One row of a panel list that is entirely a link; tabular figures keep dates/counts in line. */
export const LIST_ROW_LINK =
  "flex items-center gap-3 px-5 py-3 tabular-nums transition-colors hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-green-600/50 sm:px-6";

/** Report AI verdict pill tones (FE-9.2 queue + FE-9.4 AI review card). */
export const VERDICT_TONES = {
  violation: "bg-red-50 text-red-700",
  unclear: "bg-harvest-100 text-harvest-700",
  no_violation: "bg-green-50 text-green-800",
};
export const VERDICT_FALLBACK = "bg-gray-100 text-gray-700";

/** Ink primary button for admin actions (Try again, Review / Confirm decision). */
export const ADMIN_PRIMARY_BUTTON = `inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-ink px-4 text-sm font-semibold text-white transition-colors hover:bg-ink-hover disabled:cursor-not-allowed disabled:opacity-60 ${ADMIN_FOCUS_RING}`;

/** Quiet outlined secondary button (admin panel header actions such as "Recheck with AI"). */
export const ADMIN_SECONDARY_BUTTON = `inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-surface px-3 text-sm font-semibold text-gray-700 transition-colors enabled:hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 ${ADMIN_FOCUS_RING}`;

/** Red destructive action button (Suspend user trigger + confirm, FE-9.5). */
export const ADMIN_DANGER_BUTTON = `inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-danger-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-danger-700 disabled:cursor-not-allowed disabled:opacity-60 ${ADMIN_FOCUS_RING}`;

/** Quiet red outlined button for destructive row actions (per-row Delete, FE-9.6). */
export const ADMIN_DANGER_OUTLINE_BUTTON = `inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-surface px-3 text-sm font-semibold text-red-700 transition-colors enabled:hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 ${ADMIN_FOCUS_RING}`;
