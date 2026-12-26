import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getAdminStats: vi.fn() }));

vi.mock("@/features/admin/api", () => ({ getAdminStats: mocks.getAdminStats }));

import useAdminStats from "@/features/admin/hooks/useAdminStats";

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const statsOf = (usersTotal) => ({
  summary: { users_total: usersTotal },
  series: {},
  queue: {},
  recent: { reports: [], users: [] },
});

// FE-9.2.2 (UI17): useAdminStats loads GET /api/admin/stats once with loading / error / data
// and a retry() that starts the request again; only the latest request may update the state.
describe("FE-9.2 useAdminStats", () => {
  beforeEach(() => {
    mocks.getAdminStats.mockReset();
  });

  it("starts loading, requests the stats once, then returns the data", async () => {
    const pending = deferred();
    mocks.getAdminStats.mockReturnValue(pending.promise);
    const { result } = renderHook(() => useAdminStats());

    expect(result.current.status).toBe("loading");
    expect(result.current.data).toBeNull();
    expect(result.current.error).toBeNull();
    expect(mocks.getAdminStats).toHaveBeenCalledTimes(1);

    const stats = statsOf(12);
    await act(async () => {
      pending.resolve(stats);
    });

    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(result.current.data).toBe(stats);
    expect(result.current.error).toBeNull();
    expect(mocks.getAdminStats).toHaveBeenCalledTimes(1);
  });

  it("returns the error, and retry() goes loading → success with a fresh request", async () => {
    const failure = new Error("offline");
    mocks.getAdminStats.mockRejectedValueOnce(failure);
    const { result } = renderHook(() => useAdminStats());

    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.error).toBe(failure);
    expect(result.current.data).toBeNull();

    const pending = deferred();
    mocks.getAdminStats.mockReturnValueOnce(pending.promise);
    let retryPromise;
    act(() => {
      retryPromise = result.current.retry();
    });

    expect(result.current.status).toBe("loading");
    expect(result.current.error).toBeNull();

    const stats = statsOf(20);
    await act(async () => {
      pending.resolve(stats);
      await retryPromise;
    });

    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(result.current.data).toBe(stats);
    expect(result.current.error).toBeNull();
    expect(mocks.getAdminStats).toHaveBeenCalledTimes(2);
  });

  it("ignores an older in-flight answer after retry (the latest request wins)", async () => {
    const first = deferred();
    const second = deferred();
    mocks.getAdminStats.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const { result } = renderHook(() => useAdminStats());

    let retryPromise;
    act(() => {
      retryPromise = result.current.retry();
    });

    const latest = statsOf(9);
    const stale = statsOf(1);
    await act(async () => {
      second.resolve(latest);
      await retryPromise;
    });
    await waitFor(() => expect(result.current.data).toBe(latest));

    await act(async () => {
      first.resolve(stale);
    });

    expect(result.current.data).toBe(latest);
    expect(result.current.status).toBe("success");
    expect(result.current.error).toBeNull();
  });
});
