import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/apiClient", () => ({
  default: { get: vi.fn(), post: vi.fn(), delete: vi.fn() },
}));

import apiClient from "@/lib/apiClient";
import {
  blockUser,
  getBlockedUsers,
  getBlockStatus,
  moderationErrorCode,
  submitReport,
  unblockUser,
} from "@/features/moderation/api";
import {
  BLOCKED_USERS_MAX_PAGE_SIZE,
  BLOCKED_USERS_PAGE_SIZE,
  MODERATION_ERRORS,
  REPORT_DECISION_NOTE_MAX,
  REPORT_DETAILS_MAX,
  REPORT_MESSAGE_TEXT_MAX,
  REPORT_REASONS,
  REPORT_TARGETS,
  REPORTS_PER_HOUR,
} from "@/constants/moderation";

describe("FE-5.1 moderation constants mirror the backend", () => {
  it("lists the report targets and reasons in backend order", () => {
    expect(REPORT_TARGETS).toEqual(["message", "produce", "equipment", "blog"]);
    expect(REPORT_REASONS).toEqual([
      "spam",
      "scam_fraud",
      "harassment_abuse",
      "fake_misleading",
      "prohibited_item",
      "inappropriate_content",
      "other",
    ]);
  });

  it("matches config/moderation.php limits and the error codes the UI handles", () => {
    expect(REPORT_DETAILS_MAX).toBe(1000);
    expect(REPORT_MESSAGE_TEXT_MAX).toBe(5000);
    expect(REPORT_DECISION_NOTE_MAX).toBe(1000);
    expect(REPORTS_PER_HOUR).toBe(10);
    expect(BLOCKED_USERS_PAGE_SIZE).toBe(20);
    expect(BLOCKED_USERS_MAX_PAGE_SIZE).toBe(50);
    expect(MODERATION_ERRORS).toEqual({
      ALREADY_REPORTED: "ALREADY_REPORTED",
      ACCOUNT_SUSPENDED: "ACCOUNT_SUSPENDED",
    });
  });
});

describe("FE-5.1 moderation API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("submits a report through apiClient and returns { id, status } only", async () => {
    apiClient.post.mockResolvedValue({
      data: { success: true, data: { id: 9, status: "pending_ai" } },
    });
    const body = {
      reportable_type: "produce",
      reportable_id: 4,
      reason: "spam",
      details: "Repeated posting",
    };

    await expect(submitReport(body)).resolves.toEqual({ id: 9, status: "pending_ai" });
    expect(apiClient.post).toHaveBeenCalledWith("/reports", body);
  });

  it("blocks and unblocks with idempotent POST / DELETE and returns blocked_by_me", async () => {
    apiClient.post.mockResolvedValue({ data: { success: true, data: { blocked_by_me: true } } });
    apiClient.delete.mockResolvedValue({ data: { success: true, data: { blocked_by_me: false } } });

    await expect(blockUser(7)).resolves.toBe(true);
    expect(apiClient.post).toHaveBeenCalledWith("/users/7/block");

    await expect(unblockUser(7)).resolves.toBe(false);
    expect(apiClient.delete).toHaveBeenCalledWith("/users/7/block");
  });

  it("reads whether I blocked a user for the details pages", async () => {
    apiClient.get.mockResolvedValue({ data: { success: true, data: { blocked_by_me: true } } });

    await expect(getBlockStatus(12)).resolves.toBe(true);
    expect(apiClient.get).toHaveBeenCalledWith("/users/12/block");
  });

  it("loads my blocked users with page and per_page parameters", async () => {
    const response = {
      data: {
        success: true,
        data: [{ id: 5, name: "Karim", blocked_at: "2026-12-24T10:00:00Z" }],
        pagination: { current_page: 2, per_page: 30, total: 31, last_page: 2 },
      },
    };
    apiClient.get.mockResolvedValue(response);

    await expect(getBlockedUsers({ page: 2, perPage: 30 })).resolves.toEqual({
      data: response.data.data,
      pagination: response.data.pagination,
    });
    expect(apiClient.get).toHaveBeenCalledWith("/blocks", {
      params: { page: 2, per_page: 30 },
    });

    await getBlockedUsers();
    expect(apiClient.get).toHaveBeenLastCalledWith("/blocks", {
      params: { page: undefined, per_page: undefined },
    });
  });

  it("reads the API refusal code, ignoring axios's own error.code", () => {
    expect(moderationErrorCode({ response: { data: { code: "ALREADY_REPORTED" } } })).toBe(
      "ALREADY_REPORTED"
    );
    expect(moderationErrorCode({ code: "ERR_BAD_REQUEST", response: { data: {} } })).toBeNull();
    expect(moderationErrorCode(new Error("offline"))).toBeNull();
    expect(moderationErrorCode(null)).toBeNull();
  });
});
