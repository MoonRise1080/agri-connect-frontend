/**
 * Label / value rows for a listing's details (category, harvest date, condition…).
 * `items`: `[{ icon: LucideIcon, label, value }]`; rows with an empty value are skipped.
 */
export default function ListingSpecs({ items }) {
  const rows = items.filter((item) => item.value !== null && item.value !== undefined && item.value !== "");
  if (rows.length === 0) return null;

  return (
    <dl className="divide-y divide-gray-200 rounded-xl border border-gray-200 bg-surface">
      {rows.map(({ icon: Icon, label, value }) => (
        <div key={label} className="flex items-center gap-3 px-4 py-2.5 text-sm">
          {Icon && <Icon className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />}
          <dt className="text-gray-600">{label}</dt>
          <dd className="ml-auto text-right font-medium text-gray-900">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
