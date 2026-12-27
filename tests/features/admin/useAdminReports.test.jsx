import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getAdminReports: vi.fn() }));

vi.mock("@/features/admin/api", () => ({ getAdminReports: mocks.getAdminReports }));

import useAdminReports from "@/features/admin/hooks/useAdminReports";

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function pageOf(currentPage = 1, total = 43) {
  return {
    data: [
      { id: 51, status: "pending_ai" },
      { id: 50, status: "resolved" },
    ],
    pagination: {
      current_page: currentPage,
      per_page: 20,
      total,
      last_page: Math.max(1, Math.ceil(total / 20)),
    },
  };
}

// FE-9.3.2 (UI18): useAdminReports loads GET /api/admin/reports with only the active filters,
// per_page 20 from ADMIN_PER_PAGE, and the requested page; it refetches on filter/page changes,
// keeps loading / error / success states and lets only the latest request update the state.
describe("FE-9.3 useAdminReports", () => {
  beforeEach(() => {
    mocks.getAdminReports.mockReset();
  });

  it("loads page 1 with per_page 20 and returns the rows plus pagination", async () => {
    const pending = deferred();
    mocks.getAdminReports.mockReturnValue(pending.promise);
    const { result } = renderHook(() =>
      useAdminReports({ status: "", type: "", verdict: "", page: 1 })
    );

    expect(result.current.status).toBe("loading");
    expect(result.current.data).toBeNull();
    expect(result.current.pagination).toBeNull();
    expect(result.current.error).toBeNull();
    expect(mocks.getAdminReports).toHaveBeenCalledTimes(1);
    expect(mocks.getAdminReports).toHaveBeenCalledWith({ page: 1, per_page: 20 });

    const payload = pageOf(1);
    await act(async () => {
      pending.resolve(payload);
    });

    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(result.current.data).toEqual(payload.data);
    expect(result.current.pagination).toEqual(payload.pagination);
    expect(result.current.error).toBeNull();
    expect(mocks.getAdminReports).toHaveBeenCalledTimes(1);
  });

  it("sends only the active filters and refetches when filters or page change, ignoring a stale answer", async () => {
    const first = deferred();
    const second = deferred();
    mocks.getAdminReports.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const { result, rerender } = renderHook((filters) => useAdminReports(filters), {
      initialProps: { status: "", type: "", verdict: "", page: 1 },
    });

    expect(mocks.getAdminReports).toHaveBeenCalledTimes(1);
    expect(mocks.getAdminReports).toHaveBeenCalledWith({ page: 1, per_page: 20 });

    rerender({ status: "ai_failed", type: "produce", verdict: "violation", page: 2 });

    expect(result.current.status).toBe("loading");
    expect(mocks.getAdminReports).toHaveBeenCalledTimes(2);
    expect(mocks.getAdminReports).toHaveBeenLastCalledWith({
      status: "ai_failed",
      type: "produce",
      verdict: "violation",
      page: 2,
      per_page: 20,
    });

    const latest = pageOf(2);
    await act(async () => {
      second.resolve(latest);
    });
    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(result.current.data).toEqual(latest.data);
    expect(result.current.pagination).toEqual(latest.pagination);

    // The slower first page-1 answer must not overwrite the newer page-2 result.
    await act(async () => {
      first.resolve(pageOf(1, 20));
    });

    expect(result.current.status).toBe("success");
    expect(result.current.data).toEqual(latest.data);
    expect(result.current.pagination).toEqual(latest.pagination);
    expect(result.current.error).toBeNull();
  });

  it("returns the error, and retry() goes loading → success with a fresh request for the same query", async () => {
    const failure = new Error("offline");
    mocks.getAdminReports.mockRejectedValueOnce(failure);
    const { result } = renderHook(() => useAdminReports({ page: 2 }));

    expect(mocks.getAdminReports).toHaveBeenCalledWith({ page: 2, per_page: 20 });
    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.error).toBe(failure);
    expect(result.current.data).toBeNull();
    expect(result.current.pagination).toBeNull();

    const pending = deferred();
    mocks.getAdminReports.mockReturnValueOnce(pending.promise);
    let retryPromise;
    act(() => {
      retryPromise = result.current.retry();
    });

    expect(result.current.status).toBe("loading");
    expect(result.current.error).toBeNull();

    const payload = pageOf(2);
    await act(async () => {
      pending.resolve(payload);
      await retryPromise;
    });

    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(result.current.data).toEqual(payload.data);
    expect(result.current.pagination).toEqual(payload.pagination);
    expect(result.current.error).toBeNull();
    expect(mocks.getAdminReports).toHaveBeenCalledTimes(2);
    expect(mocks.getAdminReports).toHaveBeenLastCalledWith({ page: 2, per_page: 20 });
  });
});
