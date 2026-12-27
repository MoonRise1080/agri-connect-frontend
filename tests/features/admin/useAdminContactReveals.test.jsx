import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getAdminContactReveals: vi.fn() }));

vi.mock("@/features/admin/api", () => ({
  getAdminContactReveals: mocks.getAdminContactReveals,
}));

import useAdminContactReveals from "@/features/admin/hooks/useAdminContactReveals";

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
      {
        id: 1,
        viewer: { id: 7, name: "Karim Ahmed" },
        seller: { id: 9, name: "Nusrat Jahan" },
        listing_type: "produce",
        listing_id: 12,
        created_at: "2026-12-26T10:00:00+00:00",
      },
    ],
    pagination: {
      current_page: currentPage,
      per_page: 20,
      total,
      last_page: Math.max(1, Math.ceil(total / 20)),
    },
  };
}

// FE-9.7.2 (UI21): useAdminContactReveals loads GET /api/admin/contact-reveals with only the
// active filters, per_page 20 from ADMIN_PER_PAGE and the requested page; it refetches on
// filter/page changes and lets only the latest request win.
describe("FE-9.7 useAdminContactReveals", () => {
  beforeEach(() => {
    mocks.getAdminContactReveals.mockReset();
  });

  it("loads page 1 with per_page 20 and returns the rows plus pagination", async () => {
    const pending = deferred();
    mocks.getAdminContactReveals.mockReturnValue(pending.promise);
    const { result } = renderHook(() =>
      useAdminContactReveals({
        viewerId: "",
        sellerId: "",
        type: "",
        from: "",
        to: "",
        page: 1,
      })
    );

    expect(result.current.status).toBe("loading");
    expect(result.current.data).toBeNull();
    expect(result.current.pagination).toBeNull();
    expect(result.current.error).toBeNull();
    expect(mocks.getAdminContactReveals).toHaveBeenCalledTimes(1);
    expect(mocks.getAdminContactReveals).toHaveBeenCalledWith({ page: 1, per_page: 20 });

    const payload = pageOf(1);
    await act(async () => {
      pending.resolve(payload);
    });

    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(result.current.data).toEqual(payload.data);
    expect(result.current.pagination).toEqual(payload.pagination);
    expect(result.current.error).toBeNull();
    expect(mocks.getAdminContactReveals).toHaveBeenCalledTimes(1);
  });

  it("sends only the active filters with their API names and ignores a stale answer", async () => {
    const first = deferred();
    const second = deferred();
    mocks.getAdminContactReveals.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const { result, rerender } = renderHook((filters) => useAdminContactReveals(filters), {
      initialProps: {
        viewerId: "",
        sellerId: "",
        type: "",
        from: "",
        to: "",
        page: 1,
      },
    });

    expect(mocks.getAdminContactReveals).toHaveBeenCalledTimes(1);
    expect(mocks.getAdminContactReveals).toHaveBeenCalledWith({ page: 1, per_page: 20 });

    rerender({
      viewerId: "7",
      sellerId: "9",
      type: "produce",
      from: "2026-12-01",
      to: "2026-12-26",
      page: 2,
    });

    expect(result.current.status).toBe("loading");
    expect(mocks.getAdminContactReveals).toHaveBeenCalledTimes(2);
    expect(mocks.getAdminContactReveals).toHaveBeenLastCalledWith({
      viewer_id: "7",
      seller_id: "9",
      type: "produce",
      from: "2026-12-01",
      to: "2026-12-26",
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
    mocks.getAdminContactReveals.mockRejectedValueOnce(failure);
    const { result } = renderHook(() =>
      useAdminContactReveals({ type: "equipment", page: 2 })
    );

    expect(mocks.getAdminContactReveals).toHaveBeenCalledWith({
      type: "equipment",
      page: 2,
      per_page: 20,
    });
    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.error).toBe(failure);
    expect(result.current.data).toBeNull();
    expect(result.current.pagination).toBeNull();

    const pending = deferred();
    mocks.getAdminContactReveals.mockReturnValueOnce(pending.promise);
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
    expect(mocks.getAdminContactReveals).toHaveBeenCalledTimes(2);
    expect(mocks.getAdminContactReveals).toHaveBeenLastCalledWith({
      type: "equipment",
      page: 2,
      per_page: 20,
    });
  });
});
