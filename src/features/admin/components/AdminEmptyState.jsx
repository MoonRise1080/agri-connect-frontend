/** Quiet empty-state block for admin panels and chart bodies (FE-9.2). */
export default function AdminEmptyState({ children, className = "" }) {
  return (
    <p
      className={`flex min-h-24 items-center justify-center rounded-xl bg-gray-50 px-4 py-6 text-center text-sm text-gray-600 ${className}`}
    >
      {children}
    </p>
  );
}
