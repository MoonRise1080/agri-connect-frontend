import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getAdminReport: vi.fn() }));

vi.mock("@/features/admin/api", () => ({ getAdminReport: mocks.getAdminReport }));

import useAdminReport from "@/features/admin/hooks/useAdminReport";

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const detail = (id, overrides = {}) => ({
  id,
  status: "ai_reviewed",
  related_count: 0,
  ...overrides,
});

// FE-9.4.1 (UI18): useAdminReport loads GET /api/admin/reports/{id}, returns
// { status, data, error, retry, replace }; it refetches when the id changes, only the latest
// request may update state, and replace() puts a decision/recheck detail straight in.
describe("FE-9.4 useAdminReport", () => {
  beforeEach(() => {
    mocks.getAdminReport.mockReset();
  });

  it("loads GET /api/admin/reports/{id} and returns loading → success with the detail", async () => {
    const pending = deferred();
    mocks.getAdminReport.mockReturnValue(pending.promise);
    const { result } = renderHook(() => useAdminReport(51));

    expect(result.current.status).toBe("loading");
    expect(result.current.data).toBeNull();
    expect(result.current.error).toBeNull();
    expect(mocks.getAdminReport).toHaveBeenCalledTimes(1);
    expect(mocks.getAdminReport).toHaveBeenCalledWith(51);

    const report = detail(51);
    await act(async () => {
      pending.resolve(report);
    });

    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(result.current.data).toEqual(report);
    expect(result.current.error).toBeNull();
    expect(mocks.getAdminReport).toHaveBeenCalledTimes(1);
  });

  it("refetches when the id changes and ignores a stale answer for the old id", async () => {
    const first = deferred();
    const second = deferred();
    mocks.getAdminReport.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const { result, rerender } = renderHook((id) => useAdminReport(id), { initialProps: 51 });

    expect(mocks.getAdminReport).toHaveBeenCalledWith(51);
    rerender(52);

    expect(result.current.status).toBe("loading");
    expect(mocks.getAdminReport).toHaveBeenCalledTimes(2);
    expect(mocks.getAdminReport).toHaveBeenLastCalledWith(52);

    const latest = detail(52, { status: "ai_failed" });
    await act(async () => {
      second.resolve(latest);
    });
    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(result.current.data).toEqual(latest);

    // The slower answer for the old id must not overwrite the new report.
    await act(async () => {
      first.resolve(detail(51));
    });
    expect(result.current.status).toBe("success");
    expect(result.current.data).toEqual(latest);
    expect(result.current.error).toBeNull();
  });

  it("returns the error and retry() loads the same id again", async () => {
    const failure = new Error("offline");
    mocks.getAdminReport.mockRejectedValueOnce(failure);
    const { result } = renderHook(() => useAdminReport(51));

    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.error).toBe(failure);
    expect(result.current.data).toBeNull();

    const pending = deferred();
    mocks.getAdminReport.mockReturnValueOnce(pending.promise);
    let retryPromise;
    act(() => {
      retryPromise = result.current.retry();
    });

    expect(result.current.status).toBe("loading");
    expect(result.current.error).toBeNull();

    const report = detail(51);
    await act(async () => {
      pending.resolve(report);
      await retryPromise;
    });
    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(result.current.data).toEqual(report);
    expect(result.current.error).toBeNull();
    expect(mocks.getAdminReport).toHaveBeenCalledTimes(2);
    expect(mocks.getAdminReport).toHaveBeenLastCalledWith(51);
  });

  it("replace() sets the returned detail as success and ignores an older in-flight load", async () => {
    const pending = deferred();
    mocks.getAdminReport.mockReturnValue(pending.promise);
    const { result } = renderHook(() => useAdminReport(51));

    const updated = detail(51, { status: "resolved", decision: "no_action" });
    act(() => {
      result.current.replace(updated);
    });

    expect(result.current.status).toBe("success");
    expect(result.current.data).toBe(updated);
    expect(result.current.error).toBeNull();

    await act(async () => {
      pending.resolve(detail(51, { status: "ai_reviewed" }));
    });

    expect(result.current.status).toBe("success");
    expect(result.current.data).toBe(updated);
    expect(result.current.error).toBeNull();
  });
});
