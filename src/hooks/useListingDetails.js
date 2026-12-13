import { useCallback, useEffect, useState } from "react";

/**
 * Loads one listing for a details page (produce or equipment).
 * `load(id)` → promise of the listing (the feature's api.js).
 * Returns `status` ("loading" | "ready" | "notFound" | "error"), `listing`,
 * `retry()` and `setListing(listing)` (after an edit). Scrolls to the top when `id` changes,
 * so opening a similar listing starts at the top.
 */
export default function useListingDetails(load, id) {
  const [state, setState] = useState({ for: null, status: "loading", listing: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  useEffect(() => {
    let active = true;
    load(id)
      .then((listing) => active && setState({ for: id, status: "ready", listing }))
      .catch((error) => {
        if (!active) return;
        const status = error.response?.status === 404 ? "notFound" : "error";
        setState({ for: id, status, listing: null });
      });
    return () => {
      active = false;
    };
  }, [load, id, attempt]);

  const retry = useCallback(() => {
    setState((prev) => ({ ...prev, for: null }));
    setAttempt((n) => n + 1);
  }, []);

  const setListing = useCallback((listing) => setState((prev) => ({ ...prev, listing })), []);

  return {
    status: state.for === id ? state.status : "loading",
    listing: state.listing,
    retry,
    setListing,
  };
}
