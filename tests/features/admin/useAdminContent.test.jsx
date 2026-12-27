import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getAdminProduces: vi.fn(),
  getAdminEquipment: vi.fn(),
  getAdminBlog: vi.fn(),
  deleteAdminProduce: vi.fn(),
  deleteAdminEquipment: vi.fn(),
  deleteAdminBlog: vi.fn(),
}));

vi.mock("@/features/admin/api", () => ({ ...mocks }));

import useAdminContent from "@/features/admin/hooks/useAdminContent";

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function pageOf(rows, currentPage = 1, total = 43) {
  return {
    data: rows,
    pagination: {
      current_page: currentPage,
      per_page: 20,
      total,
      last_page: Math.max(1, Math.ceil(total / 20)),
    },
  };
}

// FE-9.6.2 (UI20): useAdminContent loads the kind's admin content list (produce, equipment
// or blog) with only the active search/category filters + page and per_page 20. It refetches
// on filter/page changes, lets only the latest request win, and removeItem() drops a deleted
// row locally (total - 1, last_page recalculated) without refetching.
describe("FE-9.6 useAdminContent", () => {
  beforeEach(() => {
    for (const fn of Object.values(mocks)) fn.mockReset();
  });

  it("loads page 1 with per_page 20 through the kind's list wrapper", async () => {
    const pending = deferred();
    mocks.getAdminProduces.mockReturnValue(pending.promise);
    const { result } = renderHook(() =>
      useAdminContent("produce", { search: "", category: "", page: 1 })
    );

    expect(result.current.status).toBe("loading");
    expect(result.current.data).toBeNull();
    expect(result.current.pagination).toBeNull();
    expect(result.current.error).toBeNull();
    expect(mocks.getAdminProduces).toHaveBeenCalledTimes(1);
    expect(mocks.getAdminProduces).toHaveBeenCalledWith({ page: 1, per_page: 20 });
    expect(mocks.getAdminEquipment).not.toHaveBeenCalled();
    expect(mocks.getAdminBlog).not.toHaveBeenCalled();

    const payload = pageOf([{ id: 12, title: "Fresh Rice" }]);
    await act(async () => {
      pending.resolve(payload);
    });

    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(result.current.data).toEqual(payload.data);
    expect(result.current.pagination).toEqual(payload.pagination);
    expect(result.current.error).toBeNull();
    expect(typeof result.current.removeItem).toBe("function");
  });

  it("sends only the active search/category filters for equipment and ignores a stale answer", async () => {
    const first = deferred();
    const second = deferred();
    mocks.getAdminEquipment.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const { result, rerender } = renderHook((filters) => useAdminContent("equipment", filters), {
      initialProps: { search: "", category: "", page: 1 },
    });

    expect(mocks.getAdminEquipment).toHaveBeenCalledTimes(1);
    expect(mocks.getAdminEquipment).toHaveBeenCalledWith({ page: 1, per_page: 20 });

    rerender({ search: "tractor", category: "tractor", page: 2 });

    expect(result.current.status).toBe("loading");
    expect(mocks.getAdminEquipment).toHaveBeenCalledTimes(2);
    expect(mocks.getAdminEquipment).toHaveBeenLastCalledWith({
      search: "tractor",
      category: "tractor",
      page: 2,
      per_page: 20,
    });

    const latest = pageOf([{ id: 204 }], 2);
    await act(async () => {
      second.resolve(latest);
    });
    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(result.current.data).toEqual(latest.data);

    // The slower first answer must not overwrite the newer result.
    await act(async () => {
      first.resolve(pageOf([{ id: 205 }], 1, 20));
    });
    expect(result.current.status).toBe("success");
    expect(result.current.data).toEqual(latest.data);
    expect(result.current.pagination).toEqual(latest.pagination);
    expect(result.current.error).toBeNull();
  });

  it("loads blog through getAdminBlog and retries the same query after an error", async () => {
    const failure = new Error("offline");
    mocks.getAdminBlog.mockRejectedValueOnce(failure);
    const { result } = renderHook(() =>
      useAdminContent("blog", { category: "Farming Tips", page: 2 })
    );

    expect(mocks.getAdminBlog).toHaveBeenCalledWith({
      category: "Farming Tips",
      page: 2,
      per_page: 20,
    });
    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.error).toBe(failure);
    expect(result.current.data).toBeNull();
    expect(result.current.pagination).toBeNull();

    const pending = deferred();
    mocks.getAdminBlog.mockReturnValueOnce(pending.promise);
    let retryPromise;
    act(() => {
      retryPromise = result.current.retry();
    });

    expect(result.current.status).toBe("loading");
    expect(result.current.error).toBeNull();

    const payload = pageOf([{ id: 31 }], 2);
    await act(async () => {
      pending.resolve(payload);
      await retryPromise;
    });
    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(result.current.data).toEqual(payload.data);
    expect(result.current.pagination).toEqual(payload.pagination);
    expect(mocks.getAdminBlog).toHaveBeenCalledTimes(2);
    expect(mocks.getAdminBlog).toHaveBeenLastCalledWith({
      category: "Farming Tips",
      page: 2,
      per_page: 20,
    });
  });

  it("removeItem drops the row and adjusts total + last_page without refetching", async () => {
    mocks.getAdminProduces.mockResolvedValue(pageOf([{ id: 1 }, { id: 2 }], 2, 21));
    const { result } = renderHook(() => useAdminContent("produce", { page: 2 }));
    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(result.current.pagination).toEqual({
      current_page: 2,
      per_page: 20,
      total: 21,
      last_page: 2,
    });

    act(() => {
      result.current.removeItem(1);
    });
    expect(result.current.data).toEqual([{ id: 2 }]);
    expect(result.current.pagination.total).toBe(20);
    expect(result.current.pagination.last_page).toBe(1);
    expect(mocks.getAdminProduces).toHaveBeenCalledTimes(1);

    // Unknown ids are a no-op.
    act(() => {
      result.current.removeItem(999);
    });
    expect(result.current.data).toEqual([{ id: 2 }]);
    expect(result.current.pagination.total).toBe(20);

    act(() => {
      result.current.removeItem(2);
    });
    expect(result.current.data).toEqual([]);
    // `total` is the whole-list count, so it drops from 20 to 19 (not to 0).
    expect(result.current.pagination.total).toBe(19);
    expect(result.current.pagination.last_page).toBe(1);
    expect(mocks.getAdminProduces).toHaveBeenCalledTimes(1);
  });

  it("removeItem brings total to 0 when the last row of the whole list is deleted", async () => {
    mocks.getAdminProduces.mockResolvedValue(pageOf([{ id: 1 }], 1, 1));
    const { result } = renderHook(() => useAdminContent("produce", { page: 1 }));
    await waitFor(() => expect(result.current.status).toBe("success"));

    act(() => {
      result.current.removeItem(1);
    });
    expect(result.current.data).toEqual([]);
    expect(result.current.pagination.total).toBe(0);
    expect(result.current.pagination.last_page).toBe(1);
  });
});
