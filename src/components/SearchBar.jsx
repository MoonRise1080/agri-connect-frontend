import { useState } from "react";

/**
 * Search field with the same submit behaviour (`onSearch(query)`).
 * - `variant="default"` (equipment pages): unchanged markup and classes.
 * - `variant="market"` (produce market, FE-7.3): borderless field inside the market bar,
 *   green focus ring on the wrapper, square arrow-less icon button with an aria-label.
 *   `placeholder`, `label` (input aria-label) and `submitLabel` (button aria-label) are
 *   passed in from the page's translations so the component stays i18n-free.
 */
const SearchBar = ({
  onSearch,
  variant = "default",
  placeholder = "Search...",
  label = "Search",
  submitLabel = "Search",
}) => {
  const [query, setQuery] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch(query);
  };

  if (variant === "market") {
    return (
      <form onSubmit={handleSubmit} className="min-w-0 flex-1">
        <div className="relative flex items-center rounded-xl focus-within:ring-2 focus-within:ring-green-600/25">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
            aria-label={label}
            className="h-11 w-full rounded-xl bg-transparent pl-4 pr-11 text-[15px] text-gray-900 placeholder:text-gray-500 focus:outline-none"
          />
          <button
            type="submit"
            aria-label={submitLabel}
            className="absolute right-1.5 inline-flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-green-700 focus-visible:outline-2 focus-visible:outline-green-600"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="basis-xl">
      <div className="relative flex items-center">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="w-full py-2 px-4 pr-10 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        <button
          type="submit"
          className="absolute right-2 text-gray-500 hover:text-gray-700"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </button>
      </div>
    </form>
  );
};

export default SearchBar;
