import { useEffect, useRef } from "react";

/**
 * Runs `task` every `intervalMs` while `enabled` and the tab is visible (plan §3.3, phase A).
 * Hidden tabs don't poll; when the tab becomes visible again the task runs at once. A run never
 * overlaps the previous one (the next one is scheduled when it ends). Errors are the task's to
 * report: a failed run just waits for the next.
 *
 * Phase B (Pusher) replaces this inside the hooks; their interface stays the same (FE-3.3.5).
 */
export default function usePolling(task, intervalMs, enabled = true) {
  const taskRef = useRef(task);
  useEffect(() => {
    taskRef.current = task;
  });

  useEffect(() => {
    if (!enabled) return undefined;
    let timer = null;
    let stopped = false;
    let running = false;

    const schedule = () => {
      clearTimeout(timer);
      if (!stopped) timer = setTimeout(tick, intervalMs);
    };
    async function tick() {
      if (stopped || running || document.visibilityState !== "visible") return; // resumes when visible
      running = true;
      try {
        await taskRef.current();
      } catch {
        // reported by the task; try again next time
      } finally {
        running = false;
        schedule();
      }
    }
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        clearTimeout(timer);
        tick();
      }
    };

    schedule();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [intervalMs, enabled]);
}
