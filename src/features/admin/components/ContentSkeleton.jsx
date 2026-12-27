function Bar({ className = "" }) {
  return (
    <span
      className={`block animate-pulse rounded-md bg-gray-200/70 motion-reduce:animate-none ${className}`}
      aria-hidden="true"
    />
  );
}

/**
 * Loading skeleton for the admin content lists (FE-9.6): six pulse rows inside the list
 * panel, mirroring the stacked mobile cards / multi-column desktop rows (thumbnail + bars).
 * `label` is the screen-reader loading text (per content kind).
 */
export default function ContentSkeleton({ label }) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      data-testid="admin-content-skeleton"
      className="px-5 pb-5 pt-3 sm:px-6 sm:pb-6"
    >
      <span className="sr-only">{label}</span>
      <div className="space-y-3">
        {Array.from({ length: 6 }, (_, index) => (
          <div
            key={index}
            className="grid grid-cols-1 gap-x-4 gap-y-3 rounded-xl border border-gray-200/70 p-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            <div className="flex items-center gap-3 sm:col-span-2 lg:col-span-1">
              <Bar className="h-14 w-14 shrink-0 rounded-xl" />
              <div className="min-w-0 flex-1">
                <Bar className="h-4 w-3/4" />
                <Bar className="mt-2 h-3 w-1/4" />
              </div>
            </div>
            <div>
              <Bar className="h-3 w-1/3" />
              <Bar className="mt-2 h-4 w-2/3" />
            </div>
            <div>
              <Bar className="h-5 w-20 rounded-full" />
              <Bar className="mt-2 h-3 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
