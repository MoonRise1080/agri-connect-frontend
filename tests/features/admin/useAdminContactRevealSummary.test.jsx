import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getAdminContactRevealSummary: vi.fn() }));

vi.mock("@/features/admin/api", () => ({
  getAdminContactRevealSummary: mocks.getAdminContactRevealSummary,
}));

import useAdminContactRevealSummary from "@/features/admin/hooks/useAdminContactRevealSummary";

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function summaryOf(days = 30, total = 18) {
  return {
    days,
    total,
    top_viewers: [{ user: { id: 7, name: "Karim Ahmed" }, count: 5 }],
    top_sellers: [{ user: { id: 9, name: "Nusrat Jahan" }, count: 3 }],
  };
}

// FE-9.7.2 (UI21): useAdminContactRevealSummary loads GET /api/admin/contact-reveals/summary
// for the requested days (default ADMIN_STATS_DAYS = 30) and lets only the latest request win.
describe("FE-9.7 useAdminContactRevealSummary", () => {
  beforeEach(() => {
    mocks.getAdminContactRevealSummary.mockReset();
  });

  it("loads the default 30-day summary and returns loading → success", async () => {
    const pending = deferred();
    mocks.getAdminContactRevealSummary.mockReturnValue(pending.promise);
    const { result } = renderHook(() => useAdminContactRevealSummary());

    expect(result.current.status).toBe("loading");
    expect(result.current.data).toBeNull();
    expect(result.current.error).toBeNull();
    expect(mocks.getAdminContactRevealSummary).toHaveBeenCalledTimes(1);
    expect(mocks.getAdminContactRevealSummary).toHaveBeenCalledWith(30);

    const payload = summaryOf(30);
    await act(async () => {
      pending.resolve(payload);
    });

    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(result.current.data).toEqual(payload);
    expect(result.current.error).toBeNull();
  });

  it("requests the days argument when it changes and ignores a stale answer", async () => {
    const first = deferred();
    const second = deferred();
    mocks.getAdminContactRevealSummary
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);
    const { result, rerender } = renderHook((days) => useAdminContactRevealSummary(days), {
      initialProps: 30,
    });

    expect(mocks.getAdminContactRevealSummary).toHaveBeenLastCalledWith(30);

    rerender(7);

    expect(result.current.status).toBe("loading");
    expect(mocks.getAdminContactRevealSummary).toHaveBeenCalledTimes(2);
    expect(mocks.getAdminContactRevealSummary).toHaveBeenLastCalledWith(7);

    const latest = summaryOf(7, 2);
    await act(async () => {
      second.resolve(latest);
    });
    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(result.current.data).toEqual(latest);

    // The slower 30-day answer must not overwrite the newer 7-day result.
    await act(async () => {
      first.resolve(summaryOf(30, 99));
    });

    expect(result.current.status).toBe("success");
    expect(result.current.data).toEqual(latest);
    expect(result.current.error).toBeNull();
  });

  it("returns the error, and retry() goes loading → success with a fresh request for the same days", async () => {
    const failure = new Error("offline");
    mocks.getAdminContactRevealSummary.mockRejectedValueOnce(failure);
    const { result } = renderHook(() => useAdminContactRevealSummary(30));

    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.error).toBe(failure);
    expect(result.current.data).toBeNull();

    const pending = deferred();
    mocks.getAdminContactRevealSummary.mockReturnValueOnce(pending.promise);
    let retryPromise;
    act(() => {
      retryPromise = result.current.retry();
    });

    expect(result.current.status).toBe("loading");
    expect(result.current.error).toBeNull();

    const payload = summaryOf(30);
    await act(async () => {
      pending.resolve(payload);
      await retryPromise;
    });

    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(result.current.data).toEqual(payload);
    expect(result.current.error).toBeNull();
    expect(mocks.getAdminContactRevealSummary).toHaveBeenCalledTimes(2);
    expect(mocks.getAdminContactRevealSummary).toHaveBeenLastCalledWith(30);
  });
});
