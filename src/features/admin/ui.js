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
