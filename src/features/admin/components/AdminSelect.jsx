import { ChevronDown } from "lucide-react";
import { ADMIN_FOCUS_RING, ADMIN_HELPER_SIZE } from "../ui";

/**
 * Labelled native select for admin filter bars (FE-9.3; reused by the other admin lists).
 * Options: `[{ value, label }]`; value "" is the "all" choice. Styled with the admin tokens
 * (bg-surface / border-gray-200) so it follows light and dark mode.
 */
export default function AdminSelect({ id, label, value, onChange, options, className = "" }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={id} className={`block font-medium text-gray-700 ${ADMIN_HELPER_SIZE}`}>
        {label}
      </label>
      <div className="relative mt-1.5">
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`h-10 w-full appearance-none truncate rounded-lg border border-gray-200 bg-surface pl-3 pr-9 text-sm font-medium text-gray-900 transition-colors hover:border-gray-300 ${ADMIN_FOCUS_RING}`}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
