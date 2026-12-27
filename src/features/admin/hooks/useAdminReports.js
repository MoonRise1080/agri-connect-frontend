import { useCallback, useEffect, useRef, useState } from "react";
import { ADMIN_PER_PAGE } from "@/constants/admin";
import { getAdminReports } from "../api";

const INITIAL = { status: "loading", data: null, pagination: null, error: null };

/**
 * Loads GET /api/admin/reports (FE-9.3.2, UI18) for the active filters and page. Returns
 * `{ status: "loading" | "success" | "error", data, pagination, error, retry }`.
 * Only active filters (status, type, verdict) are sent, always with `per_page` = ADMIN_PER_PAGE.
 * A filter or page change starts a fresh request; only the latest request may update the
 * state, so a slow older answer never overwrites a newer one, and nothing updates after unmount.
 */
export default function useAdminReports({ status = "", type = "", verdict = "", page = 1 } = {}) {
  const [state, setState] = useState(INITIAL);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setState((previous) => ({ ...previous, status: "loading", error: null }));

    const params = { page, per_page: ADMIN_PER_PAGE };
    if (status) params.status = status;
    if (type) params.type = type;
    if (verdict) params.verdict = verdict;

    try {
      const result = await getAdminReports(params);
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
  }, [status, type, verdict, page]);

  useEffect(() => {
    load();
    return () => {
      requestId.current += 1;
    };
  }, [load]);

  return { ...state, retry: load };
}
