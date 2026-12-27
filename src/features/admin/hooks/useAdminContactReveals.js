import { useCallback, useEffect, useRef, useState } from "react";
import { ADMIN_PER_PAGE } from "@/constants/admin";
import { getAdminContactReveals } from "../api";

const INITIAL = { status: "loading", data: null, pagination: null, error: null };

/**
 * Loads GET /api/admin/contact-reveals (FE-9.7.2, UI21) for the active viewer, seller, type
 * and date-range filters and page. Returns `{ status: "loading" | "success" | "error", data,
 * pagination, error, retry }`. Only active filters are sent, always with `per_page` =
 * ADMIN_PER_PAGE; the API parameter names are viewer_id, seller_id, type, from and to.
 * A filter or page change starts a fresh request; only the latest request may update the
 * state, so a slow older answer never overwrites a newer one, and nothing updates after unmount.
 */
export default function useAdminContactReveals({
  viewerId = "",
  sellerId = "",
  type = "",
  from = "",
  to = "",
  page = 1,
} = {}) {
  const [state, setState] = useState(INITIAL);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setState((previous) => ({ ...previous, status: "loading", error: null }));

    const params = { page, per_page: ADMIN_PER_PAGE };
    if (viewerId) params.viewer_id = viewerId;
    if (sellerId) params.seller_id = sellerId;
    if (type) params.type = type;
    if (from) params.from = from;
    if (to) params.to = to;

    try {
      const result = await getAdminContactReveals(params);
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
  }, [viewerId, sellerId, type, from, to, page]);

  useEffect(() => {
    load();
    return () => {
      requestId.current += 1;
    };
  }, [load]);

  return { ...state, retry: load };
}
