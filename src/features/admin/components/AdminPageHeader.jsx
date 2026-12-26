/**
 * Page header for admin pages (UI23): Bricolage Grotesque title, muted description and an
 * optional right-hand actions cluster. Use inside the page <section> (not the layout top bar).
 */
export default function AdminPageHeader({ title, description, children }) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="font-display text-[28px] font-bold leading-[1.15] tracking-[-0.025em] text-gray-900 sm:text-[32px]">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-2xl text-sm leading-5 text-gray-600">{description}</p>
        )}
      </div>
      {children && <div className="flex shrink-0 items-center gap-2">{children}</div>}
    </header>
  );
}
