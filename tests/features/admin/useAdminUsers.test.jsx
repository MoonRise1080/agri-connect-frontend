import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getAdminUsers: vi.fn() }));

vi.mock("@/features/admin/api", () => ({ getAdminUsers: mocks.getAdminUsers }));

import useAdminUsers from "@/features/admin/hooks/useAdminUsers";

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
      { id: 7, name: "Karim Ahmed" },
      { id: 4, name: "Nusrat Jahan" },
    ],
    pagination: {
      current_page: currentPage,
      per_page: 20,
      total,
      last_page: Math.max(1, Math.ceil(total / 20)),
    },
  };
}

// FE-9.5.2 (UI19): useAdminUsers loads GET /api/admin/users with only the active filters,
// per_page 20 from ADMIN_PER_PAGE, and the requested page; it refetches on filter/page
// changes, keeps loading / error / success states and lets only the latest request win.
describe("FE-9.5 useAdminUsers", () => {
  beforeEach(() => {
    mocks.getAdminUsers.mockReset();
  });

  it("loads page 1 with per_page 20 and returns the rows plus pagination", async () => {
    const pending = deferred();
    mocks.getAdminUsers.mockReturnValue(pending.promise);
    const { result } = renderHook(() =>
      useAdminUsers({ search: "", role: "", suspended: "", page: 1 })
    );

    expect(result.current.status).toBe("loading");
    expect(result.current.data).toBeNull();
    expect(result.current.pagination).toBeNull();
    expect(result.current.error).toBeNull();
    expect(mocks.getAdminUsers).toHaveBeenCalledTimes(1);
    expect(mocks.getAdminUsers).toHaveBeenCalledWith({ page: 1, per_page: 20 });

    const payload = pageOf(1);
    await act(async () => {
      pending.resolve(payload);
    });

    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(result.current.data).toEqual(payload.data);
    expect(result.current.pagination).toEqual(payload.pagination);
    expect(result.current.error).toBeNull();
    expect(mocks.getAdminUsers).toHaveBeenCalledTimes(1);
  });

  it("sends only the active filters (including suspended=0) and ignores a stale answer", async () => {
    const first = deferred();
    const second = deferred();
    mocks.getAdminUsers.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const { result, rerender } = renderHook((filters) => useAdminUsers(filters), {
      initialProps: { search: "", role: "", suspended: "", page: 1 },
    });

    expect(mocks.getAdminUsers).toHaveBeenCalledTimes(1);
    expect(mocks.getAdminUsers).toHaveBeenCalledWith({ page: 1, per_page: 20 });

    rerender({ search: "karim", role: "admin", suspended: "0", page: 2 });

    expect(result.current.status).toBe("loading");
    expect(mocks.getAdminUsers).toHaveBeenCalledTimes(2);
    expect(mocks.getAdminUsers).toHaveBeenLastCalledWith({
      search: "karim",
      role: "admin",
      suspended: "0",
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

  it("sends suspended=1 as a filter too", async () => {
    mocks.getAdminUsers.mockResolvedValue(pageOf(1));
    renderHook(() => useAdminUsers({ suspended: "1", page: 1 }));

    expect(mocks.getAdminUsers).toHaveBeenCalledWith({
      suspended: "1",
      page: 1,
      per_page: 20,
    });
  });

  it("returns the error, and retry() goes loading → success with a fresh request for the same query", async () => {
    const failure = new Error("offline");
    mocks.getAdminUsers.mockRejectedValueOnce(failure);
    const { result } = renderHook(() =>
      useAdminUsers({ search: "karim", role: "", suspended: "", page: 2 })
    );

    expect(mocks.getAdminUsers).toHaveBeenCalledWith({
      search: "karim",
      page: 2,
      per_page: 20,
    });
    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.error).toBe(failure);
    expect(result.current.data).toBeNull();
    expect(result.current.pagination).toBeNull();

    const pending = deferred();
    mocks.getAdminUsers.mockReturnValueOnce(pending.promise);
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
    expect(mocks.getAdminUsers).toHaveBeenCalledTimes(2);
    expect(mocks.getAdminUsers).toHaveBeenLastCalledWith({
      search: "karim",
      page: 2,
      per_page: 20,
    });
  });
});
