/**
 * Admin panel rules and display lists (Phase 9, plan §3.9, decisions UI16–UI22).
 * Must match the backend's config/admin.php and app/Enums/{ReportStatus,AiVerdict,AiSeverity,
 * ReportDecision,UserRole,AdminActionType}.php (keep them in step).
 * Report targets and reasons are reused from src/constants/moderation.js.
 */

// config/admin.php limits.
export const ADMIN_PER_PAGE = 20;
export const ADMIN_MAX_PER_PAGE = 50;
export const ADMIN_REASON_MAX = 500;
export const ADMIN_STATS_DAYS = 30;
export const ADMIN_TOP_LIMIT = 5;

// app/Enums/ReportStatus.php
export const REPORT_STATUSES = ["pending_ai", "ai_reviewed", "ai_failed", "resolved"];
export const REPORT_STATUS_LABELS = {
  pending_ai: "admin.status.pending_ai",
  ai_reviewed: "admin.status.ai_reviewed",
  ai_failed: "admin.status.ai_failed",
  resolved: "admin.status.resolved",
};

// app/Enums/AiVerdict.php (advisory only; an admin always decides)
export const AI_VERDICTS = ["violation", "unclear", "no_violation"];
export const AI_VERDICT_LABELS = {
  violation: "admin.verdict.violation",
  unclear: "admin.verdict.unclear",
  no_violation: "admin.verdict.no_violation",
};

// app/Enums/AiSeverity.php
export const AI_SEVERITIES = ["low", "medium", "high"];
export const AI_SEVERITY_LABELS = {
  low: "admin.severity.low",
  medium: "admin.severity.medium",
  high: "admin.severity.high",
};

// app/Enums/AiCategory.php (AI advisory categories on the report detail page)
export const AI_CATEGORIES = [
  "spam",
  "scam_fraud",
  "harassment_hate",
  "threat_violence",
  "sexual_content",
  "prohibited_item",
  "fake_misleading",
  "privacy_violation",
  "other",
];
export const AI_CATEGORY_LABELS = {
  spam: "admin.aiCategory.spam",
  scam_fraud: "admin.aiCategory.scam_fraud",
  harassment_hate: "admin.aiCategory.harassment_hate",
  threat_violence: "admin.aiCategory.threat_violence",
  sexual_content: "admin.aiCategory.sexual_content",
  prohibited_item: "admin.aiCategory.prohibited_item",
  fake_misleading: "admin.aiCategory.fake_misleading",
  privacy_violation: "admin.aiCategory.privacy_violation",
  other: "admin.aiCategory.other",
};

// app/Enums/ReportDecision.php
export const REPORT_DECISIONS = ["no_action", "remove_content", "warn_user", "suspend_user"];
export const REPORT_DECISION_LABELS = {
  no_action: "admin.decision.no_action",
  remove_content: "admin.decision.remove_content",
  warn_user: "admin.decision.warn_user",
  suspend_user: "admin.decision.suspend_user",
};

// app/Enums/UserRole.php (admin users list/detail, FE-9.5; role changes stay manual in Supabase)
export const USER_ROLES = ["user", "admin"];
export const USER_ROLE_LABELS = {
  user: "admin.role.user",
  admin: "admin.role.admin",
};

// app/Support/ListingTypes (contact-reveals `type` filter and listing_type rows, FE-9.7)
export const LISTING_TYPES = ["produce", "equipment"];

// app/Enums/AdminActionType.php (labels for the Activity audit table)
export const ADMIN_ACTION_TYPES = [
  "user_suspended",
  "user_unsuspended",
  "produce_deleted",
  "equipment_deleted",
  "blog_deleted",
];
export const ADMIN_ACTION_LABELS = {
  user_suspended: "admin.action.user_suspended",
  user_unsuspended: "admin.action.user_unsuspended",
  produce_deleted: "admin.action.produce_deleted",
  equipment_deleted: "admin.action.equipment_deleted",
  blog_deleted: "admin.action.blog_deleted",
};
