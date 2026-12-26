import { ADMIN_CARD, ADMIN_HELPER_TEXT } from "../ui";

/**
 * Surface panel for admin pages (UI23, refined 2026-12-26): rounded-2xl white/dark-surface
 * card with a 1px gray-200 border, a soft panel shadow, an optional Bricolage title, 13px
 * meta line and header action. `padded={false}` lets list panels run their rows edge to edge
 * (the list adds its own px-5/6 rows).
 */
export default function AdminPanel({
  title,
  meta,
  action,
  children,
  className = "",
  padded = true,
}) {
  return (
    <section className={`flex flex-col ${ADMIN_CARD} ${className}`}>
      {(title || action) && (
        <header className="flex items-start justify-between gap-3 px-5 pt-5 sm:px-6 sm:pt-6">
          <div className="min-w-0">
            {title && (
              <h2 className="font-display text-[17px] font-semibold leading-snug tracking-[-0.01em] text-gray-900">
                {title}
              </h2>
            )}
            {meta && (
              <p className={`mt-1 tabular-nums ${ADMIN_HELPER_TEXT}`}>{meta}</p>
            )}
          </div>
          {action}
        </header>
      )}
      <div
        className={`flex flex-1 flex-col ${
          padded ? "px-5 pb-5 pt-4 sm:px-6 sm:pb-6" : "pb-0 pt-3"
        }`}
      >
        {children}
      </div>
    </section>
  );
}
