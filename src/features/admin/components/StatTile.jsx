import { ADMIN_HELPER_TEXT } from "../ui";

/**
 * One metric tile (UI17 + UI23): muted label, big Bricolage Grotesque number with tabular
 * digits and an optional small note. Rendered inside a <dl>; has no border of its own, so it
 * sits inside an AdminPanel (the "At a glance" panel on the overview, later detail pages).
 */
export default function StatTile({ label, value, meta, size = "lg", className = "" }) {
  return (
    <div className={className}>
      <dt
        className={`font-medium text-gray-700 ${
          size === "sm" ? "text-[13px] leading-5" : "text-sm"
        }`}
      >
        {label}
      </dt>
      <dd
        className={`mt-1.5 font-display font-bold leading-none tracking-tight text-gray-900 tabular-nums ${
          size === "sm" ? "text-2xl" : "text-[32px]"
        }`}
      >
        {value}
      </dd>
      {meta && <dd className={`mt-1.5 tabular-nums ${ADMIN_HELPER_TEXT}`}>{meta}</dd>}
    </div>
  );
}
