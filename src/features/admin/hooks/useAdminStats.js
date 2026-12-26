import { useCallback, useEffect, useRef, useState } from "react";
import { getAdminStats } from "../api";

const INITIAL = { status: "loading", data: null, error: null };

/**
 * Loads GET /api/admin/stats once on mount (FE-9.2.2). Returns
 * `{ status: "loading" | "success" | "error", data, error, retry }`.
 * `retry()` starts a fresh request; only the latest request may update the state, so a slow
 * older answer never overwrites a newer one and nothing updates after unmount.
 */
export default function useAdminStats() {
  const [state, setState] = useState(INITIAL);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setState((previous) => ({ ...previous, status: "loading", error: null }));
    try {
      const data = await getAdminStats();
      if (requestId.current !== id) return;
      setState({ status: "success", data, error: null });
    } catch (error) {
      if (requestId.current !== id) return;
      setState({ status: "error", data: null, error });
    }
  }, []);

  useEffect(() => {
    load();
    return () => {
      requestId.current += 1;
    };
  }, [load]);

  return { ...state, retry: load };
}
