import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Paginated, filterable listing feed with infinite scroll.
 * Shared by the produce and equipment markets.
 *
 * @param fetchPage  async (params) => ({ data: [], pagination: { current_page, last_page } })
 *                   Must be a stable function (e.g. imported from a feature api.js).
 * @param perPage    page size sent as `per_page`
 */
export default function useListingFeed(fetchPage, perPage) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false); // first page / filter change
  const [loadingMore, setLoadingMore] = useState(false); // next pages
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({ category: "all", search: "" });

  const nextPageRef = useRef(1);
  const busyRef = useRef(false);
  const requestIdRef = useRef(0); // ignores responses from outdated requests

  const load = useCallback(
    async (reset) => {
      if (!reset && busyRef.current) return;

      const requestId = ++requestIdRef.current;
      const page = reset ? 1 : nextPageRef.current;
      busyRef.current = true;
      setError(null);
      (reset ? setLoading : setLoadingMore)(true);

      try {
        const response = await fetchPage({
          page,
          per_page: perPage,
          ...(filters.category !== "all" && { category: filters.category }),
          ...(filters.search && { search: filters.search }),
        });
        if (requestId !== requestIdRef.current) return;

        const pageItems = Array.isArray(response.data) ? response.data : [];
        setItems((prev) => (reset ? pageItems : [...prev, ...pageItems]));

        const { current_page = page, last_page = page } = response.pagination || {};
        nextPageRef.current = current_page + 1;
        setHasMore(current_page < last_page);
      } catch (err) {
        if (requestId === requestIdRef.current) setError(err);
      } finally {
        if (requestId === requestIdRef.current) {
          busyRef.current = false;
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [fetchPage, perPage, filters]
  );

  // Reload from page 1 whenever filters or page size change
  useEffect(() => {
    load(true);
  }, [load]);

  const loadMore = useCallback(() => {
    if (hasMore && !busyRef.current) load(false);
  }, [hasMore, load]);

  // Infinite scroll: load the next page when near the bottom
  useEffect(() => {
    const onScroll = () => {
      const nearBottom =
        window.innerHeight + document.documentElement.scrollTop >=
        document.documentElement.offsetHeight - 1000;
      if (nearBottom) loadMore();
    };
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, [loadMore]);

  const setCategory = useCallback(
    (category) => setFilters((prev) => ({ ...prev, category: category || "all" })),
    []
  );
  const setSearch = useCallback(
    (search) => setFilters((prev) => ({ ...prev, search })),
    []
  );
  const reload = useCallback(() => load(true), [load]);
  // After the owner edits or deletes a listing from its card
  const replaceItem = useCallback(
    (listing) => setItems((prev) => prev.map((item) => (item.id === listing.id ? listing : item))),
    []
  );
  const removeItem = useCallback((id) => setItems((prev) => prev.filter((item) => item.id !== id)), []);

  return { items, loading, loadingMore, hasMore, error, filters, setCategory, setSearch, reload, replaceItem, removeItem };
}
