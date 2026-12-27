import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/apiClient", () => ({
  default: { get: vi.fn(), post: vi.fn(), delete: vi.fn() },
}));

import apiClient from "@/lib/apiClient";
import {
  decideAdminReport,
  deleteAdminBlog,
  deleteAdminEquipment,
  deleteAdminProduce,
  getAdminActions,
  getAdminBlog,
  getAdminContactRevealSummary,
  getAdminContactReveals,
  getAdminEquipment,
  getAdminList,
  getAdminProduces,
  getAdminReport,
  getAdminReports,
  getAdminStats,
  getAdminUser,
  getAdminUsers,
  recheckAdminReport,
  suspendAdminUser,
  unsuspendAdminUser,
} from "@/features/admin/api";

// FE-9.1.2 / FE-9.2.2 (decision UI22): all admin HTTP goes through features/admin/api.js -> apiClient.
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

// FE-9.2.2 (UI17): GET /api/admin/stats → { summary, series, queue, recent } under `data`.
describe("FE-9.2 getAdminStats", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("GETs /admin/stats and returns the dashboard data object", async () => {
    const stats = {
      summary: { users_total: 3 },
      series: { users: [] },
      queue: { needs_attention: 0 },
      recent: { reports: [], users: [] },
    };
    apiClient.get.mockResolvedValue({ data: { success: true, data: stats } });

    await expect(getAdminStats()).resolves.toBe(stats);
    expect(apiClient.get).toHaveBeenCalledTimes(1);
    expect(apiClient.get).toHaveBeenCalledWith("/admin/stats");
  });

  it("rejects unchanged so the hook and page can show the API message", async () => {
    const error = { response: { status: 500, data: { error: "Server error." } } };
    apiClient.get.mockRejectedValue(error);

    await expect(getAdminStats()).rejects.toBe(error);
  });
});

// FE-9.3.1 (UI18): GET /api/admin/reports?status=&type=&verdict=&per_page=&page=
// → { data: AdminReportSummaryResource[], pagination }.
describe("FE-9.3 getAdminReports", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("GETs /admin/reports with the filters, page and per_page and unwraps the list envelope", async () => {
    const response = {
      data: {
        success: true,
        data: [{ id: 51, status: "pending_ai", reportable_type: "produce", reportable_id: 12 }],
        pagination: { current_page: 2, per_page: 20, total: 21, last_page: 2 },
      },
    };
    apiClient.get.mockResolvedValue(response);
    const params = {
      status: "pending_ai",
      type: "produce",
      verdict: "violation",
      page: 2,
      per_page: 20,
    };

    await expect(getAdminReports(params)).resolves.toEqual({
      data: response.data.data,
      pagination: response.data.pagination,
    });
    expect(apiClient.get).toHaveBeenCalledTimes(1);
    expect(apiClient.get).toHaveBeenCalledWith("/admin/reports", { params });
  });

  it("rejects unchanged so the reports page can show the API message", async () => {
    const error = { response: { status: 500, data: { error: "Reports are unavailable." } } };
    apiClient.get.mockRejectedValue(error);

    await expect(getAdminReports({ page: 1, per_page: 20 })).rejects.toBe(error);
    expect(apiClient.get).toHaveBeenCalledWith("/admin/reports", {
      params: { page: 1, per_page: 20 },
    });
  });
});

// FE-9.4.1 (UI18): GET /api/admin/reports/{id}, POST .../decision and POST .../recheck
// (BE-5.6, backend moderation notes) all unwrap the detail under `data`.
describe("FE-9.4 admin report detail API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const detail = { id: 51, status: "ai_reviewed", related_count: 2 };

  it("getAdminReport GETs /admin/reports/{id} and returns the detail", async () => {
    apiClient.get.mockResolvedValue({ data: { success: true, data: detail } });

    await expect(getAdminReport(51)).resolves.toEqual(detail);
    expect(apiClient.get).toHaveBeenCalledTimes(1);
    expect(apiClient.get).toHaveBeenCalledWith("/admin/reports/51");
  });

  it("decideAdminReport POSTs the decision body and returns the updated detail", async () => {
    const updated = { ...detail, status: "resolved", decision: "warn_user" };
    const body = { decision: "warn_user", note: "Keep listings accurate." };
    apiClient.post.mockResolvedValue({ data: { success: true, data: updated } });

    await expect(decideAdminReport(51, body)).resolves.toEqual(updated);
    expect(apiClient.post).toHaveBeenCalledTimes(1);
    expect(apiClient.post).toHaveBeenCalledWith("/admin/reports/51/decision", body);
  });

  it("recheckAdminReport POSTs to /admin/reports/{id}/recheck with no body and returns the updated detail", async () => {
    const updated = { ...detail, status: "pending_ai", ai_report: null };
    apiClient.post.mockResolvedValue({ data: { success: true, data: updated } });

    await expect(recheckAdminReport(51)).resolves.toEqual(updated);
    expect(apiClient.post).toHaveBeenCalledTimes(1);
    expect(apiClient.post).toHaveBeenCalledWith("/admin/reports/51/recheck");
  });

  it("rejects load, decision and recheck errors unchanged so the page can show the API message", async () => {
    const error = {
      response: {
        status: 409,
        data: { error: "This report is already resolved.", code: "REPORT_RESOLVED" },
      },
    };
    apiClient.get.mockRejectedValue(error);
    apiClient.post.mockRejectedValue(error);

    await expect(getAdminReport(51)).rejects.toBe(error);
    await expect(decideAdminReport(51, { decision: "no_action" })).rejects.toBe(error);
    await expect(recheckAdminReport(51)).rejects.toBe(error);
  });
});

// FE-9.5.1 (UI19): GET /api/admin/users, GET /api/admin/users/{id} and the direct
// suspend / unsuspend actions (BE-9.3, backend docs/notes/admin-panel.md).
describe("FE-9.5 admin users API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const adminUser = { id: 7, name: "Karim Ahmed", role: "user", suspended_at: null };

  it("getAdminUsers GETs /admin/users with the filters, page and per_page and unwraps the list envelope", async () => {
    const response = {
      data: {
        success: true,
        data: [adminUser],
        pagination: { current_page: 2, per_page: 20, total: 43, last_page: 3 },
      },
    };
    apiClient.get.mockResolvedValue(response);
    const params = { search: "karim", role: "user", suspended: "0", page: 2, per_page: 20 };

    await expect(getAdminUsers(params)).resolves.toEqual({
      data: response.data.data,
      pagination: response.data.pagination,
    });
    expect(apiClient.get).toHaveBeenCalledTimes(1);
    expect(apiClient.get).toHaveBeenCalledWith("/admin/users", { params });
  });

  it("getAdminUser GETs /admin/users/{id} and returns the admin user", async () => {
    apiClient.get.mockResolvedValue({ data: { success: true, data: adminUser } });

    await expect(getAdminUser(7)).resolves.toEqual(adminUser);
    expect(apiClient.get).toHaveBeenCalledTimes(1);
    expect(apiClient.get).toHaveBeenCalledWith("/admin/users/7");
  });

  it("suspendAdminUser POSTs the body and returns the updated user with the cascade counts", async () => {
    const result = {
      user: { ...adminUser, suspended_at: "2026-12-27T09:00:00+00:00" },
      cascade: { reports_about_resolved: 2, reports_filed_resolved: 1 },
    };
    apiClient.post.mockResolvedValue({
      data: { success: true, data: result.user, cascade: result.cascade },
    });
    const body = { reason: "Repeated spam listings." };

    await expect(suspendAdminUser(7, body)).resolves.toEqual(result);
    expect(apiClient.post).toHaveBeenCalledTimes(1);
    expect(apiClient.post).toHaveBeenCalledWith("/admin/users/7/suspend", body);
  });

  it("unsuspendAdminUser POSTs to /admin/users/{id}/unsuspend with no body and returns the user", async () => {
    const updated = { ...adminUser, suspended_at: null };
    apiClient.post.mockResolvedValue({ data: { success: true, data: updated } });

    await expect(unsuspendAdminUser(7)).resolves.toEqual(updated);
    expect(apiClient.post).toHaveBeenCalledTimes(1);
    expect(apiClient.post).toHaveBeenCalledWith("/admin/users/7/unsuspend");
  });

  it("rejects list, detail, suspend and unsuspend errors unchanged so pages can show the API message", async () => {
    const error = {
      response: {
        status: 409,
        data: { error: "This user is already suspended.", code: "ALREADY_SUSPENDED" },
      },
    };
    apiClient.get.mockRejectedValue(error);
    apiClient.post.mockRejectedValue(error);

    await expect(getAdminUsers({ page: 1, per_page: 20 })).rejects.toBe(error);
    await expect(getAdminUser(7)).rejects.toBe(error);
    await expect(suspendAdminUser(7, {})).rejects.toBe(error);
    await expect(unsuspendAdminUser(7)).rejects.toBe(error);
  });
});

// FE-9.6.1 (UI20): content lists (GET /api/admin/produces|equipment|blog) and direct delete
// (DELETE /api/admin/{produces|equipment|blog}/{id} with optional { reason } in the body).
describe("FE-9.6 admin content API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const pagination = { current_page: 2, per_page: 20, total: 43, last_page: 3 };

  it("getAdminProduces GETs /admin/produces with the filters and unwraps the list envelope", async () => {
    const rows = [{ id: 12, title: "Fresh Rice" }];
    apiClient.get.mockResolvedValue({ data: { success: true, data: rows, pagination } });
    const params = { search: "rice", category: "grains", page: 2, per_page: 20 };

    await expect(getAdminProduces(params)).resolves.toEqual({ data: rows, pagination });
    expect(apiClient.get).toHaveBeenCalledTimes(1);
    expect(apiClient.get).toHaveBeenCalledWith("/admin/produces", { params });
  });

  it("getAdminEquipment GETs /admin/equipment with the filters and unwraps the list envelope", async () => {
    const rows = [{ id: 204, title: "Sonalika Tractor" }];
    apiClient.get.mockResolvedValue({ data: { success: true, data: rows, pagination } });
    const params = { category: "tractor", page: 2, per_page: 20 };

    await expect(getAdminEquipment(params)).resolves.toEqual({ data: rows, pagination });
    expect(apiClient.get).toHaveBeenCalledTimes(1);
    expect(apiClient.get).toHaveBeenCalledWith("/admin/equipment", { params });
  });

  it("getAdminBlog GETs /admin/blog with the filters and unwraps the list envelope", async () => {
    const rows = [{ id: 31, title: "Rice prices this week" }];
    apiClient.get.mockResolvedValue({ data: { success: true, data: rows, pagination } });
    const params = { search: "rice", category: "Market Update", page: 2, per_page: 20 };

    await expect(getAdminBlog(params)).resolves.toEqual({ data: rows, pagination });
    expect(apiClient.get).toHaveBeenCalledTimes(1);
    expect(apiClient.get).toHaveBeenCalledWith("/admin/blog", { params });
  });

  it("deleteAdminProduce sends DELETE /admin/produces/{id} with the reason in `data`", async () => {
    apiClient.delete.mockResolvedValue({ data: { success: true } });

    await expect(
      deleteAdminProduce(12, { reason: "Spam listing." })
    ).resolves.toBeUndefined();
    expect(apiClient.delete).toHaveBeenCalledTimes(1);
    expect(apiClient.delete).toHaveBeenCalledWith("/admin/produces/12", {
      data: { reason: "Spam listing." },
    });
  });

  it("deleteAdminEquipment sends DELETE /admin/equipment/{id} with the reason in `data`", async () => {
    apiClient.delete.mockResolvedValue({ data: { success: true } });

    await expect(
      deleteAdminEquipment(204, { reason: "Wrong category." })
    ).resolves.toBeUndefined();
    expect(apiClient.delete).toHaveBeenCalledTimes(1);
    expect(apiClient.delete).toHaveBeenCalledWith("/admin/equipment/204", {
      data: { reason: "Wrong category." },
    });
  });

  it("deleteAdminBlog sends DELETE /admin/blog/{id} with an empty body when no reason is given", async () => {
    apiClient.delete.mockResolvedValue({ data: { success: true } });

    await expect(deleteAdminBlog(31)).resolves.toBeUndefined();
    expect(apiClient.delete).toHaveBeenCalledTimes(1);
    expect(apiClient.delete).toHaveBeenCalledWith("/admin/blog/31", { data: {} });
  });

  it("rejects list and delete errors unchanged so pages can show the API message", async () => {
    const error = {
      response: {
        status: 404,
        data: { error: "Listing not found.", code: "LISTING_NOT_FOUND" },
      },
    };
    apiClient.get.mockRejectedValue(error);
    apiClient.delete.mockRejectedValue(error);

    await expect(getAdminProduces({ page: 1, per_page: 20 })).rejects.toBe(error);
    await expect(getAdminEquipment({ page: 1, per_page: 20 })).rejects.toBe(error);
    await expect(getAdminBlog({ page: 1, per_page: 20 })).rejects.toBe(error);
    await expect(deleteAdminProduce(12, {})).rejects.toBe(error);
    await expect(deleteAdminEquipment(204, {})).rejects.toBe(error);
    await expect(deleteAdminBlog(31, {})).rejects.toBe(error);
  });
});

// FE-9.7.1 (UI21): GET /api/admin/contact-reveals, GET /api/admin/contact-reveals/summary
// and GET /api/admin/actions (BE-9.5–BE-9.6, backend docs/notes/admin-panel.md).
describe("FE-9.7 admin contact reveals and audit log API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const pagination = { current_page: 2, per_page: 20, total: 43, last_page: 3 };

  it("getAdminContactReveals GETs /admin/contact-reveals with the filters and unwraps the list envelope", async () => {
    const rows = [
      {
        id: 1,
        viewer: { id: 7, name: "Karim Ahmed" },
        seller: { id: 9, name: "Nusrat Jahan" },
        listing_type: "produce",
        listing_id: 12,
        created_at: "2026-12-26T10:00:00+00:00",
      },
    ];
    apiClient.get.mockResolvedValue({ data: { success: true, data: rows, pagination } });
    const params = {
      viewer_id: "7",
      seller_id: "9",
      type: "produce",
      from: "2026-12-01",
      to: "2026-12-26",
      page: 2,
      per_page: 20,
    };

    await expect(getAdminContactReveals(params)).resolves.toEqual({ data: rows, pagination });
    expect(apiClient.get).toHaveBeenCalledTimes(1);
    expect(apiClient.get).toHaveBeenCalledWith("/admin/contact-reveals", { params });
  });

  it("getAdminContactRevealSummary GETs /admin/contact-reveals/summary with days and returns the summary", async () => {
    const summary = {
      days: 30,
      total: 18,
      top_viewers: [{ user: { id: 7, name: "Karim Ahmed" }, count: 5 }],
      top_sellers: [{ user: { id: 9, name: "Nusrat Jahan" }, count: 3 }],
    };
    apiClient.get.mockResolvedValue({ data: { success: true, data: summary } });

    await expect(getAdminContactRevealSummary(30)).resolves.toEqual(summary);
    expect(apiClient.get).toHaveBeenCalledTimes(1);
    expect(apiClient.get).toHaveBeenCalledWith("/admin/contact-reveals/summary", {
      params: { days: 30 },
    });
  });

  it("getAdminActions GETs /admin/actions with the filters and unwraps the list envelope", async () => {
    const rows = [
      {
        id: 101,
        admin: { id: 1, name: "Sadia Rahman" },
        action: "user_suspended",
        target_type: "user",
        target_id: 7,
        target_label: "Karim Ahmed",
        reason: "Repeated spam listings.",
        meta: null,
        created_at: "2026-12-26T10:00:00+00:00",
      },
    ];
    apiClient.get.mockResolvedValue({ data: { success: true, data: rows, pagination } });
    const params = { action: "user_suspended", admin_id: "4", page: 2, per_page: 20 };

    await expect(getAdminActions(params)).resolves.toEqual({ data: rows, pagination });
    expect(apiClient.get).toHaveBeenCalledTimes(1);
    expect(apiClient.get).toHaveBeenCalledWith("/admin/actions", { params });
  });

  it("rejects contact-reveal, summary and action errors unchanged so pages can show the API message", async () => {
    const error = {
      response: {
        status: 403,
        data: { error: "You do not have permission.", code: "FORBIDDEN" },
      },
    };
    apiClient.get.mockRejectedValue(error);

    await expect(getAdminContactReveals({ page: 1, per_page: 20 })).rejects.toBe(error);
    await expect(getAdminContactRevealSummary(30)).rejects.toBe(error);
    await expect(getAdminActions({ page: 1, per_page: 20 })).rejects.toBe(error);
  });
});
