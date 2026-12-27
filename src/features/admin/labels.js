import {
  ADMIN_ACTION_LABELS,
  AI_CATEGORY_LABELS,
  AI_SEVERITY_LABELS,
  AI_VERDICT_LABELS,
  REPORT_DECISION_LABELS,
  USER_ROLE_LABELS,
} from "@/constants/admin";
import { REPORT_REASONS } from "@/constants/moderation";

/**
 * Shared admin display-label helpers (FE-9.3; reused by the report detail and other admin
 * pages). Enum values stay in src/constants/ — these only map a value to its `admin.*` /
 * `moderation.reason.*` translation key. Unknown values pass through unchanged.
 */

const TARGET_LABEL_KEYS = {
  message: "admin.target.message",
  user: "admin.target.user",
  produce: "admin.target.produce",
  equipment: "admin.target.equipment",
  blog: "admin.target.blog",
};

function lookup(labels, value) {
  return typeof value === "string" && Object.hasOwn(labels, value) ? labels[value] : null;
}

/** "produce" → "Produce listing"; unknown types pass through ("" for null). */
export function reportTargetLabel(type, t) {
  const key = lookup(TARGET_LABEL_KEYS, type);
  return key ? t(key) : (type ?? "");
}

/** "scam_fraud" → "Scam or fraud"; unknown reasons pass through ("" for null). */
export function reportReasonLabel(reason, t) {
  return typeof reason === "string" && REPORT_REASONS.includes(reason)
    ? t(`moderation.reason.${reason}`)
    : (reason ?? "");
}

/** AI verdict label from constants/admin.js; unknown values pass through ("" for null). */
export function reportVerdictLabel(verdict, t) {
  const key = lookup(AI_VERDICT_LABELS, verdict);
  return key ? t(key) : (verdict ?? "");
}

/** AI severity label from constants/admin.js; unknown values pass through ("" for null). */
export function reportSeverityLabel(severity, t) {
  const key = lookup(AI_SEVERITY_LABELS, severity);
  return key ? t(key) : (severity ?? "");
}

/** Report decision label from constants/admin.js; unknown values pass through ("" for null). */
export function reportDecisionLabel(decision, t) {
  const key = lookup(REPORT_DECISION_LABELS, decision);
  return key ? t(key) : (decision ?? "");
}

/** AI moderation category label from constants/admin.js; unknown values pass through. */
export function aiCategoryLabel(category, t) {
  const key = lookup(AI_CATEGORY_LABELS, category);
  return key ? t(key) : (category ?? "");
}

/** User role label from constants/admin.js; unknown values pass through ("" for null). */
export function userRoleLabel(role, t) {
  const key = lookup(USER_ROLE_LABELS, role);
  return key ? t(key) : (role ?? "");
}

/** Admin audit action label from constants/admin.js; unknown values pass through ("" for null). */
export function adminActionLabel(action, t) {
  const key = lookup(ADMIN_ACTION_LABELS, action);
  return key ? t(key) : (action ?? "");
}
