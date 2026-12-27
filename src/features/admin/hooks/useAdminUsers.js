import { useCallback, useEffect, useRef, useState } from "react";
import { ADMIN_PER_PAGE } from "@/constants/admin";
import { getAdminUsers } from "../api";

const INITIAL = { status: "loading", data: null, pagination: null, error: null };

/**
 * Loads GET /api/admin/users (FE-9.5.2, UI19) for the active search, role and suspended
 * filters and page. Returns `{ status: "loading" | "success" | "error", data, pagination,
 * error, retry }`. Only active filters are sent, always with `per_page` = ADMIN_PER_PAGE;
 * `suspended` is "1" (suspended) or "0" (active), so "0" is sent like any other value.
 * A filter or page change starts a fresh request; only the latest request may update the
 * state, so a slow older answer never overwrites a newer one, and nothing updates after unmount.
 */
export default function useAdminUsers({ search = "", role = "", suspended = "", page = 1 } = {}) {
  const [state, setState] = useState(INITIAL);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setState((previous) => ({ ...previous, status: "loading", error: null }));

    const params = { page, per_page: ADMIN_PER_PAGE };
    if (search) params.search = search;
    if (role) params.role = role;
    if (suspended === "1" || suspended === "0") params.suspended = suspended;

    try {
      const result = await getAdminUsers(params);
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
  }, [search, role, suspended, page]);

  useEffect(() => {
    load();
    return () => {
      requestId.current += 1;
    };
  }, [load]);

  return { ...state, retry: load };
}
