import apiClient from "@/lib/apiClient";

/*
 * Admin panel API (Phase 9, plan §3.9, decisions UI16–UI22). Every admin HTTP call goes
 * through apiClient (src/lib/apiClient.js); components never call apiClient, fetch or axios
 * directly, and admin responses / user data are never logged. Backend: routes/admin.php
 * (BE-9.1–BE-9.6) plus the Phase 5 admin report routes in routes/moderation.php.
 * Endpoint wrappers are added by their tasks (stats: FE-9.2; reports: FE-9.3–9.4; ...).
 */

/**
 * Thin wrapper for admin list endpoints: GET /api/admin{path} → { data, pagination }.
 * Errors reject unchanged so callers can show getErrorMessage(error, fallback).
 */
export async function getAdminList(path, params) {
  const { data } = await apiClient.get(`/admin${path}`, { params });
  return { data: data.data, pagination: data.pagination };
}

/**
 * GET /api/admin/stats (BE-9.2, FE-9.2): the overview dashboard data
 * → { summary, series, queue, recent } with 30 zero-filled daily buckets per series.
 */
export async function getAdminStats() {
  const { data } = await apiClient.get("/admin/stats");
  return data.data;
}

/**
 * GET /api/admin/reports?status=&type=&verdict=&per_page=&page= (BE-5.6.1, FE-9.3.1):
 * the paginated report queue newest first → { data: AdminReportSummaryResource[],
 * pagination: { current_page, per_page, total, last_page } }.
 */
export async function getAdminReports(params) {
  return getAdminList("/reports", params);
}

/**
 * GET /api/admin/reports/{id} (BE-5.6.1, FE-9.4.1): the full report detail
 * → { id, …, snapshot, ai_report, reporter, reported_user, decided_by, related_count }.
 * Unknown ids reject with 404 REPORT_NOT_FOUND.
 */
export async function getAdminReport(id) {
  const { data } = await apiClient.get(`/admin/reports/${id}`);
  return data.data;
}

/**
 * POST /api/admin/reports/{id}/decision (BE-5.6.2, FE-9.4.1): record the admin decision
 * `{ decision, note? }` and return the updated detail.
 * Already resolved → 409 REPORT_RESOLVED; validation → 422.
 */
export async function decideAdminReport(id, body) {
  const { data } = await apiClient.post(`/admin/reports/${id}/decision`, body);
  return data.data;
}

/**
 * POST /api/admin/reports/{id}/recheck (BE-5.6.3, FE-9.4.1): clear the AI result and queue a
 * fresh check (only from ai_failed / ai_reviewed) → the updated detail.
 * 409 REPORT_RESOLVED or REPORT_PENDING.
 */
export async function recheckAdminReport(id) {
  const { data } = await apiClient.post(`/admin/reports/${id}/recheck`);
  return data.data;
}

/**
 * GET /api/admin/users?search=&role=&suspended=&per_page=&page= (BE-9.3, FE-9.5.1):
 * the paginated users list newest first (`suspended` is "1" or "0") →
 * { data: AdminUserResource[], pagination: { current_page, per_page, total, last_page } }.
 */
export async function getAdminUsers(params) {
  return getAdminList("/users", params);
}

/**
 * GET /api/admin/users/{id} (BE-9.3, FE-9.5.1): one user with the admin-only fields and the
 * seven activity counts → AdminUserResource. Unknown ids reject with 404 USER_NOT_FOUND.
 */
export async function getAdminUser(id) {
  const { data } = await apiClient.get(`/admin/users/${id}`);
  return data.data;
}

/**
 * POST /api/admin/users/{id}/suspend (BE-9.3, FE-9.5.1): suspend the user with an optional
 * reason `{ reason? }` (≤ admin.reason_max) and resolve their open reports →
 * { user: AdminUserResource, cascade: { reports_about_resolved, reports_filed_resolved } }.
 * 404 USER_NOT_FOUND, 422 CANNOT_SUSPEND_SELF, 409 ALREADY_SUSPENDED.
 */
export async function suspendAdminUser(id, body = {}) {
  const { data } = await apiClient.post(`/admin/users/${id}/suspend`, body);
  return { user: data.data, cascade: data.cascade };
}

/**
 * POST /api/admin/users/{id}/unsuspend (BE-9.3, FE-9.5.1): clear the suspension (no body);
 * reports stay as they are → the updated AdminUserResource.
 * 404 USER_NOT_FOUND, 409 NOT_SUSPENDED.
 */
export async function unsuspendAdminUser(id) {
  const { data } = await apiClient.post(`/admin/users/${id}/unsuspend`);
  return data.data;
}

/**
 * GET /api/admin/produces?search=&category=&per_page=&page= (BE-9.4, FE-9.6.1): the paginated
 * produce listings newest first (search matches the title) → { data: AdminProduceResource[],
 * pagination: { current_page, per_page, total, last_page } }.
 */
export async function getAdminProduces(params) {
  return getAdminList("/produces", params);
}

/**
 * GET /api/admin/equipment?search=&category=&per_page=&page= (BE-9.4, FE-9.6.1): the paginated
 * equipment listings newest first (search matches the title) → { data, pagination }.
 */
export async function getAdminEquipment(params) {
  return getAdminList("/equipment", params);
}

/**
 * GET /api/admin/blog?search=&category=&per_page=&page= (BE-9.4, FE-9.6.1): the paginated
 * blog posts newest first (search matches the title or description) → { data, pagination }.
 */
export async function getAdminBlog(params) {
  return getAdminList("/blog", params);
}

/**
 * DELETE /api/admin/{produces|equipment|blog}/{id} with an optional JSON body `{ reason? }`
 * (≤ admin.reason_max, FE-9.6.1). The backend answers `{ success: true }` and rejects with
 * 404 LISTING_NOT_FOUND (listings) or BLOG_NOT_FOUND (blog). The optional reason travels in
 * axios' `data` option so it is the request body of the DELETE.
 */
async function deleteAdminContent(path, id, body = {}) {
  await apiClient.delete(`/admin${path}/${id}`, { data: body });
}

export async function deleteAdminProduce(id, body = {}) {
  return deleteAdminContent("/produces", id, body);
}

export async function deleteAdminEquipment(id, body = {}) {
  return deleteAdminContent("/equipment", id, body);
}

export async function deleteAdminBlog(id, body = {}) {
  return deleteAdminContent("/blog", id, body);
}

/**
 * GET /api/admin/contact-reveals?viewer_id=&seller_id=&type=&from=&to=&per_page=&page=
 * (BE-9.5.2, FE-9.7.1): the paginated contact-reveal log newest first → { data, pagination }.
 * Rows: { id, viewer, seller, listing_type, listing_id, created_at } (no phone number).
 */
export async function getAdminContactReveals(params) {
  return getAdminList("/contact-reveals", params);
}

/**
 * GET /api/admin/contact-reveals/summary?days=30 (BE-9.5.2, FE-9.7.1): the last-N-days
 * summary → { days, total, top_viewers: [{ user, count }], top_sellers: [{ user, count }] }.
 */
export async function getAdminContactRevealSummary(days) {
  const { data } = await apiClient.get("/admin/contact-reveals/summary", {
    params: { days },
  });
  return data.data;
}

/**
 * GET /api/admin/actions?action=&admin_id=&per_page=&page= (BE-9.6.1, FE-9.7.1): the read-only
 * admin audit log newest first → { data: AdminActionResource[], pagination }.
 */
export async function getAdminActions(params) {
  return getAdminList("/actions", params);
}
