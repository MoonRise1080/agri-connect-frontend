import { describe, expect, it } from "vitest";
import {
  ADMIN_ACTION_LABELS,
  ADMIN_ACTION_TYPES,
  ADMIN_MAX_PER_PAGE,
  ADMIN_PER_PAGE,
  ADMIN_REASON_MAX,
  ADMIN_STATS_DAYS,
  ADMIN_TOP_LIMIT,
  AI_CATEGORIES,
  AI_CATEGORY_LABELS,
  AI_SEVERITIES,
  AI_SEVERITY_LABELS,
  AI_VERDICT_LABELS,
  AI_VERDICTS,
  LISTING_TYPES,
  REPORT_DECISIONS,
  REPORT_DECISION_LABELS,
  REPORT_STATUSES,
  REPORT_STATUS_LABELS,
  USER_ROLES,
  USER_ROLE_LABELS,
} from "@/constants/admin";
import { REPORT_REASONS, REPORT_TARGETS } from "@/constants/moderation";
import { translations } from "@/i18n/translations";

// FE-9.1.1 (plan §3.9, decision UI16): admin constants mirror the backend's
// config/admin.php and app/Enums/{ReportStatus,AiVerdict,AiSeverity,ReportDecision,AdminActionType}.php.
describe("FE-9.1 admin constants mirror the backend", () => {
  it("mirrors config/admin.php limits", () => {
    expect(ADMIN_PER_PAGE).toBe(20);
    expect(ADMIN_MAX_PER_PAGE).toBe(50);
    expect(ADMIN_REASON_MAX).toBe(500);
    expect(ADMIN_STATS_DAYS).toBe(30);
    expect(ADMIN_TOP_LIMIT).toBe(5);
  });

  it("lists the backend enum values in backend order", () => {
    expect(REPORT_STATUSES).toEqual(["pending_ai", "ai_reviewed", "ai_failed", "resolved"]);
    expect(AI_VERDICTS).toEqual(["violation", "unclear", "no_violation"]);
    expect(AI_SEVERITIES).toEqual(["low", "medium", "high"]);
    expect(AI_CATEGORIES).toEqual([
      "spam",
      "scam_fraud",
      "harassment_hate",
      "threat_violence",
      "sexual_content",
      "prohibited_item",
      "fake_misleading",
      "privacy_violation",
      "other",
    ]);
    expect(REPORT_DECISIONS).toEqual(["no_action", "remove_content", "warn_user", "suspend_user"]);
    expect(USER_ROLES).toEqual(["user", "admin"]);
    expect(ADMIN_ACTION_TYPES).toEqual([
      "user_suspended",
      "user_unsuspended",
      "produce_deleted",
      "equipment_deleted",
      "blog_deleted",
    ]);
    expect(LISTING_TYPES).toEqual(["produce", "equipment"]);
  });

  it("has the shared admin target and account-fallback translations for FE-9.7", () => {
    expect(translations.en["admin.target.user"]).toBe("User");
    expect(translations.en["admin.common.accountUnavailable"]).toBe("Account unavailable");
  });

  it("gives every enum value an admin.* label key that exists in the English translations", () => {
    const groups = [
      [REPORT_STATUSES, REPORT_STATUS_LABELS],
      [AI_VERDICTS, AI_VERDICT_LABELS],
      [AI_SEVERITIES, AI_SEVERITY_LABELS],
      [AI_CATEGORIES, AI_CATEGORY_LABELS],
      [REPORT_DECISIONS, REPORT_DECISION_LABELS],
      [USER_ROLES, USER_ROLE_LABELS],
      [ADMIN_ACTION_TYPES, ADMIN_ACTION_LABELS],
    ];

    for (const [values, labels] of groups) {
      expect(Object.keys(labels).sort()).toEqual([...values].sort());
      for (const value of values) {
        const key = labels[value];
        expect(key.startsWith("admin."), key).toBe(true);
        expect(typeof translations.en[key], key).toBe("string");
        expect(translations.en[key].length, key).toBeGreaterThan(0);
      }
    }
  });

  it("reuses the report targets and reasons from the moderation constants", () => {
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
});
