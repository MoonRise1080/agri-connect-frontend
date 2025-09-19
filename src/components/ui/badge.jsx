export function Badge({ children, className, ...props }) {
  return (
    <span
      className={`px-2 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-800 ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}
