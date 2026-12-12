/** Shared input look: surface background, readable text and placeholder in both modes. */
export const inputClass =
  "bg-surface w-full rounded-lg border border-gray-400 px-3 py-2.5 text-gray-900 shadow-sm placeholder:text-gray-500 focus:border-green-600 focus:ring-2 focus:ring-green-600/30 focus:outline-none disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-600";

/**
 * Label, hint, error and "missing" marker around one profile input.
 * A missing field gets an amber "Required" badge and an amber input border;
 * the field background stays neutral so it reads well in light and dark mode.
 */
export default function ProfileField({ id, label, hint, error, highlighted = false, optional = false, optionalLabel, requiredLabel, children }) {
  return (
    <div
      className={`space-y-1.5 ${
        highlighted && !error ? "[&_input]:border-harvest-500 [&_select]:border-harvest-500" : ""
      } ${error ? "[&_input]:border-danger-600 [&_select]:border-danger-600" : ""}`}
    >
      <label htmlFor={id} className="flex items-center gap-2 text-sm font-semibold text-gray-800">
        {label}
        {optional && <span className="text-sm font-normal text-gray-600">({optionalLabel})</span>}
        {highlighted && (
          <span className="rounded-full bg-harvest-100 px-2 py-0.5 text-xs font-semibold text-harvest-700">
            {requiredLabel}
          </span>
        )}
      </label>
      {children}
      {hint && !error && <p className="text-sm text-gray-600">{hint}</p>}
      {error && (
        <p id={id ? `${id}-error` : undefined} role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
