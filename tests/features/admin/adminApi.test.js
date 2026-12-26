import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/apiClient", () => ({
  default: { get: vi.fn(), post: vi.fn(), delete: vi.fn() },
}));

import apiClient from "@/lib/apiClient";
import { getAdminList } from "@/features/admin/api";

// FE-9.1.2 (decision UI22): all admin HTTP goes through features/admin/api.js -> apiClient.
describe("FE-9.1 admin API plumbing", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls apiClient under /admin and unwraps the { data, pagination } list envelope", async () => {
    const response = {
      data: {
        success: true,
        data: [{ id: 4, name: "Karim" }],
        pagination: { current_page: 2, per_page: 20, total: 21, last_page: 2 },
      },
    };
    apiClient.get.mockResolvedValue(response);

    await expect(getAdminList("/users", { page: 2, per_page: 20 })).resolves.toEqual({
      data: response.data.data,
      pagination: response.data.pagination,
    });
    expect(apiClient.get).toHaveBeenCalledTimes(1);
    expect(apiClient.get).toHaveBeenCalledWith("/admin/users", {
      params: { page: 2, per_page: 20 },
    });
  });

  it("lets API errors reject unchanged so pages can show getErrorMessage(error)", async () => {
    const error = { response: { status: 403, data: { error: "You do not have permission." } } };
    apiClient.get.mockRejectedValue(error);

    await expect(getAdminList("/stats")).rejects.toBe(error);
    expect(apiClient.get).toHaveBeenCalledWith("/admin/stats", { params: undefined });
  });
});
