import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getAdminUser: vi.fn() }));

vi.mock("@/features/admin/api", () => ({ getAdminUser: mocks.getAdminUser }));

import useAdminUser from "@/features/admin/hooks/useAdminUser";

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const user = (id, overrides = {}) => ({
  id,
  name: `User ${id}`,
  role: "user",
  suspended_at: null,
  ...overrides,
});

// FE-9.5.3 (UI19): useAdminUser loads GET /api/admin/users/{id}, returns
// { status, data, error, retry, replace }; it refetches when the id changes, only the latest
// request may update state, and replace() puts a suspend/unsuspend response straight in.
describe("FE-9.5 useAdminUser", () => {
  beforeEach(() => {
    mocks.getAdminUser.mockReset();
  });

  it("loads GET /api/admin/users/{id} and returns loading → success with the user", async () => {
    const pending = deferred();
    mocks.getAdminUser.mockReturnValue(pending.promise);
    const { result } = renderHook(() => useAdminUser(7));

    expect(result.current.status).toBe("loading");
    expect(result.current.data).toBeNull();
    expect(result.current.error).toBeNull();
    expect(mocks.getAdminUser).toHaveBeenCalledTimes(1);
    expect(mocks.getAdminUser).toHaveBeenCalledWith(7);

    const detail = user(7);
    await act(async () => {
      pending.resolve(detail);
    });

    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(result.current.data).toEqual(detail);
    expect(result.current.error).toBeNull();
    expect(mocks.getAdminUser).toHaveBeenCalledTimes(1);
  });

  it("refetches when the id changes and ignores a stale answer for the old id", async () => {
    const first = deferred();
    const second = deferred();
    mocks.getAdminUser.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const { result, rerender } = renderHook((id) => useAdminUser(id), { initialProps: 7 });

    expect(mocks.getAdminUser).toHaveBeenCalledWith(7);
    rerender(8);

    expect(result.current.status).toBe("loading");
    expect(mocks.getAdminUser).toHaveBeenCalledTimes(2);
    expect(mocks.getAdminUser).toHaveBeenLastCalledWith(8);

    const latest = user(8, { name: "Rashed Mia" });
    await act(async () => {
      second.resolve(latest);
    });
    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(result.current.data).toEqual(latest);

    // The slower answer for the old id must not overwrite the new user.
    await act(async () => {
      first.resolve(user(7));
    });
    expect(result.current.status).toBe("success");
    expect(result.current.data).toEqual(latest);
    expect(result.current.error).toBeNull();
  });

  it("returns the error and retry() loads the same id again", async () => {
    const failure = new Error("offline");
    mocks.getAdminUser.mockRejectedValueOnce(failure);
    const { result } = renderHook(() => useAdminUser(7));

    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.error).toBe(failure);
    expect(result.current.data).toBeNull();

    const pending = deferred();
    mocks.getAdminUser.mockReturnValueOnce(pending.promise);
    let retryPromise;
    act(() => {
      retryPromise = result.current.retry();
    });

    expect(result.current.status).toBe("loading");
    expect(result.current.error).toBeNull();

    const detail = user(7);
    await act(async () => {
      pending.resolve(detail);
      await retryPromise;
    });
    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(result.current.data).toEqual(detail);
    expect(result.current.error).toBeNull();
    expect(mocks.getAdminUser).toHaveBeenCalledTimes(2);
    expect(mocks.getAdminUser).toHaveBeenLastCalledWith(7);
  });

  it("replace() sets the returned user as success and ignores an older in-flight load", async () => {
    const pending = deferred();
    mocks.getAdminUser.mockReturnValue(pending.promise);
    const { result } = renderHook(() => useAdminUser(7));

    const updated = user(7, { suspended_at: "2026-12-27T09:00:00+00:00" });
    act(() => {
      result.current.replace(updated);
    });

    expect(result.current.status).toBe("success");
    expect(result.current.data).toBe(updated);
    expect(result.current.error).toBeNull();

    await act(async () => {
      pending.resolve(user(7));
    });

    expect(result.current.status).toBe("success");
    expect(result.current.data).toBe(updated);
    expect(result.current.error).toBeNull();
  });
});
