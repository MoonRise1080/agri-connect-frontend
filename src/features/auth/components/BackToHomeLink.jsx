import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

/**
 * "← Back to home" at the top left of the full-page auth screens (/login, /signup, /reset-password).
 * The page wrapper must be `relative` and leave room at the top (`pt-16`) so it doesn't cover the card.
 */
export default function BackToHomeLink() {
  return (
    <Link
      to="/"
      className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-md bg-surface/80 px-3 py-2 text-sm font-semibold text-gray-700 shadow-sm ring-1 ring-inset ring-gray-200 transition hover:bg-surface hover:text-green-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      Back to home
    </Link>
  );
}
