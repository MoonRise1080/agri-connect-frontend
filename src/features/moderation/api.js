import apiClient from "@/lib/apiClient";

/*
 * Moderation API (backend BE-5.1–BE-5.6, routes/moderation.php). All endpoints need a logged-in
 * user. Shapes: backend docs/notes/messaging-api.md ("Blocking, reporting and AI moderation").
 */

/**
 * POST /api/reports: report a message, listing or blog post (BE-5.4, MOD1).
 * `body` = { reportable_type: "message"|"produce"|"equipment"|"blog", reportable_id, reason,
 * details?, message_text? }. Message reports carry the reporter browser's decrypted text;
 * listings and blog posts never send their content (the server takes the snapshot).
 * → { id, status } only — the reporter never sees the AI verdict or the admin decision.
 * Rejects 409 ALREADY_REPORTED, 403 FORBIDDEN, 404 TARGET_NOT_FOUND, 422, 429 (10 an hour).
 */
export async function submitReport(body) {
  const { data } = await apiClient.post("/reports", body);
  return data.data;
}

/** Block a user (BE-5.2, BL1; idempotent). → true. 422 CANNOT_BLOCK_SELF, 404 USER_NOT_FOUND. */
export async function blockUser(userId) {
  const { data } = await apiClient.post(`/users/${userId}/block`);
  return data.data.blocked_by_me;
}

/** Unblock a user (idempotent). → false. 404 USER_NOT_FOUND. */
export async function unblockUser(userId) {
  const { data } = await apiClient.delete(`/users/${userId}/block`);
  return data.data.blocked_by_me;
}

/**
 * Whether I blocked this user, for the details pages. → boolean. Own block only: the API never
 * reveals whether they blocked me. 404 USER_NOT_FOUND.
 */
export async function getBlockStatus(userId) {
  const { data } = await apiClient.get(`/users/${userId}/block`);
  return data.data.blocked_by_me;
}

/**
 * The users I blocked, newest block first. → { data: [public user + blocked_at], pagination }.
 * `per_page` defaults to 20 on the server and is capped at 50.
 */
export async function getBlockedUsers({ page, perPage } = {}) {
  const { data } = await apiClient.get("/blocks", { params: { page, per_page: perPage } });
  return { data: data.data, pagination: data.pagination };
}

/** The refusal `code` of a moderation API error (e.g. "ALREADY_REPORTED"), or null. */
export function moderationErrorCode(error) {
  return error?.response?.data?.code ?? null;
}
