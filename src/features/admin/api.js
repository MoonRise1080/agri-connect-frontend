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
