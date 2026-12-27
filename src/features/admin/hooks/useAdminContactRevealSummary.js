import { useCallback, useEffect, useRef, useState } from "react";
import { ADMIN_STATS_DAYS } from "@/constants/admin";
import { getAdminContactRevealSummary } from "../api";

const INITIAL = { status: "loading", data: null, error: null };

/**
 * Loads GET /api/admin/contact-reveals/summary?days=N (FE-9.7.2, UI21): the period total and
 * the top viewers / top sellers by reveal count. Defaults to ADMIN_STATS_DAYS (30) days.
 * Returns `{ status: "loading" | "success" | "error", data, error, retry }`; only the latest
 * request may update the state, so a slow older answer never overwrites a newer one, and
 * nothing updates after unmount.
 */
export default function useAdminContactRevealSummary(days = ADMIN_STATS_DAYS) {
  const [state, setState] = useState(INITIAL);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setState((previous) => ({ ...previous, status: "loading", error: null }));

    try {
      const summary = await getAdminContactRevealSummary(days);
      if (requestId.current !== id) return;
      setState({ status: "success", data: summary, error: null });
    } catch (error) {
      if (requestId.current !== id) return;
      setState({ status: "error", data: null, error });
    }
  }, [days]);

  useEffect(() => {
    load();
    return () => {
      requestId.current += 1;
    };
  }, [load]);

  return { ...state, retry: load };
}
