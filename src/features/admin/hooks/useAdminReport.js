import { useCallback, useEffect, useRef, useState } from "react";
import { getAdminReport } from "../api";

const INITIAL = { status: "loading", data: null, error: null };

/**
 * Loads GET /api/admin/reports/{id} (FE-9.4.1, UI18). Returns
 * `{ status: "loading" | "success" | "error", data, error, retry, replace }`.
 * A new id starts a fresh request; only the latest request may update the state, so a slow
 * older answer never overwrites a newer one, and nothing updates after unmount.
 * `replace(report)` puts the detail returned by a decision / recheck straight into success
 * and discards any older in-flight load.
 */
export default function useAdminReport(id) {
  const [state, setState] = useState(INITIAL);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const request = ++requestId.current;
    setState((previous) => ({ ...previous, status: "loading", error: null }));
    try {
      const report = await getAdminReport(id);
      if (requestId.current !== request) return;
      setState({ status: "success", data: report, error: null });
    } catch (error) {
      if (requestId.current !== request) return;
      setState({ status: "error", data: null, error });
    }
  }, [id]);

  useEffect(() => {
    load();
    return () => {
      requestId.current += 1;
    };
  }, [load]);

  const replace = useCallback((report) => {
    requestId.current += 1;
    setState({ status: "success", data: report, error: null });
  }, []);

  return { ...state, retry: load, replace };
}
