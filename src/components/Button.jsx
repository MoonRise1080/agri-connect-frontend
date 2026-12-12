import React from "react";
import { Link } from "react-router-dom";

export default function Button({
  variant = "default",
  className = "",
  children,
  to,
  ...props
}) {
  const finalClasses =
    className ||
    [
      "px-4 py-2 rounded-md font-medium transition-colors",
      variant === "default" && "bg-green-600 hover:bg-brand-700 text-white",
      variant === "ghost" &&
        "text-gray-700 hover:text-green-600 hover:bg-gray-100",
      // Inset ring instead of a border so it is the same size as "default"
      variant === "outline" &&
        "bg-surface text-green-700 font-semibold ring-2 ring-inset ring-green-600 hover:bg-green-50 aria-expanded:bg-green-50",
    ]
      .filter(Boolean)
      .join(" ");

  if (to) {
    return (
      <Link to={to} className={finalClasses} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <button className={finalClasses} {...props}>
      {children}
    </button>
  );
}
