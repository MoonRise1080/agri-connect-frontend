import { useCallback, useEffect, useRef, useState } from "react";
import { ADMIN_PER_PAGE } from "@/constants/admin";
import { CONTENT_CONFIG } from "../content";

const INITIAL = { status: "loading", data: null, pagination: null, error: null };

/**
 * Loads the admin content list for `kind` ("produce" | "equipment" | "blog") from
 * GET /api/admin/{produces|equipment|blog} (FE-9.6.2, UI20). Returns
 * `{ status: "loading" | "success" | "error", data, pagination, error, retry, removeItem }`.
 * Only active search/category filters are sent, always with `per_page` = ADMIN_PER_PAGE and
 * the requested page. A filter or page change starts a fresh request; only the latest request
 * may update the state, so a slow older answer never overwrites a newer one.
 * `removeItem(id)` drops a just-deleted row from the current page without refetching and
 * recalculates `pagination.total` and `last_page` (so the page's out-of-range clamp steps back
 * to the previous page when the last row of a later page goes away).
 */
export default function useAdminContent(kind, { search = "", category = "", page = 1 } = {}) {
  const config = CONTENT_CONFIG[kind];
  const [state, setState] = useState(INITIAL);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setState((previous) => ({ ...previous, status: "loading", error: null }));

    const params = { page, per_page: ADMIN_PER_PAGE };
    if (search) params.search = search;
    if (category) params.category = category;

    try {
      const result = await config.fetchList(params);
      if (requestId.current !== id) return;
      setState({
        status: "success",
        data: result.data,
        pagination: result.pagination,
        error: null,
      });
    } catch (error) {
      if (requestId.current !== id) return;
      setState({ status: "error", data: null, pagination: null, error });
    }
  }, [config, search, category, page]);

  useEffect(() => {
    load();
    return () => {
      requestId.current += 1;
    };
  }, [load]);

  const removeItem = useCallback((itemId) => {
    setState((previous) => {
      if (previous.status !== "success" || !Array.isArray(previous.data)) return previous;
      const rows = previous.data.filter((row) => row.id !== itemId);
      if (rows.length === previous.data.length) return previous;

      const perPage = Math.max(1, Number(previous.pagination?.per_page ?? ADMIN_PER_PAGE));
      const total = Math.max(0, Number(previous.pagination?.total ?? previous.data.length) - 1);
      return {
        ...previous,
        data: rows,
        pagination: {
          ...previous.pagination,
          total,
          last_page: Math.max(1, Math.ceil(total / perPage)),
        },
      };
    });
  }, []);

  return { ...state, retry: load, removeItem };
}
