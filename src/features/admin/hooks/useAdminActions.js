import { useCallback, useEffect, useRef, useState } from "react";
import { ADMIN_PER_PAGE } from "@/constants/admin";
import { getAdminActions } from "../api";

const INITIAL = { status: "loading", data: null, pagination: null, error: null };

/**
 * Loads GET /api/admin/actions (FE-9.7.3, UI21) for the active action and admin filters and
 * page. Returns `{ status: "loading" | "success" | "error", data, pagination, error, retry }`.
 * Only active filters are sent, always with `per_page` = ADMIN_PER_PAGE; the API parameter
 * names are action and admin_id. A filter or page change starts a fresh request; only the
 * latest request may update the state, and nothing updates after unmount.
 */
export default function useAdminActions({ action = "", adminId = "", page = 1 } = {}) {
  const [state, setState] = useState(INITIAL);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setState((previous) => ({ ...previous, status: "loading", error: null }));

    const params = { page, per_page: ADMIN_PER_PAGE };
    if (action) params.action = action;
    if (adminId) params.admin_id = adminId;

    try {
      const result = await getAdminActions(params);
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
  }, [action, adminId, page]);

  useEffect(() => {
    load();
    return () => {
      requestId.current += 1;
    };
  }, [load]);

  return { ...state, retry: load };
}
