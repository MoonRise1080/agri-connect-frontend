/**
 * Moderation rules (Phase 5, decisions BL1 and MOD1–MOD4). Must match the backend's
 * config/moderation.php and app/Enums/Report*.php (keep them in step).
 */

// What can be reported (app/Enums/ReportTarget.php; morph map names).
export const REPORT_TARGETS = ["message", "produce", "equipment", "blog"];

// Why something is reported (app/Enums/ReportReason.php; config/moderation.php reports.reasons).
export const REPORT_REASONS = [
  "spam",
  "scam_fraud",
  "harassment_abuse",
  "fake_misleading",
  "prohibited_item",
  "inappropriate_content",
  "other",
];

// Report limits (config/moderation.php `reports`).
export const REPORT_DETAILS_MAX = 1000;
export const REPORT_MESSAGE_TEXT_MAX = 5000;
export const REPORT_DECISION_NOTE_MAX = 1000;
export const REPORTS_PER_HOUR = 10;

// GET /api/blocks page size (config/moderation.php `blocks`).
export const BLOCKED_USERS_PAGE_SIZE = 20;
export const BLOCKED_USERS_MAX_PAGE_SIZE = 50;

// Refusal codes the moderation UI handles (read with `moderationErrorCode(error)`).
export const MODERATION_ERRORS = {
  ALREADY_REPORTED: "ALREADY_REPORTED",
  ACCOUNT_SUSPENDED: "ACCOUNT_SUSPENDED",
};
