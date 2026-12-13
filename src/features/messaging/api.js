import apiClient from "@/lib/apiClient";

/**
 * The seller's phone number for a listing (backend BE-2.3). `type`: "produce" | "equipment".
 * Needs a logged-in user with a complete profile; 20 an hour.
 * Resolves to "+8801…"; rejects with 404 (seller hides it), 422 (own listing) or 429.
 */
export async function revealPhone(type, id) {
  const { data } = await apiClient.get(`/listings/${type}/${id}/contact`);
  return data.phone;
}

/*
 * Messaging keys (backend BE-3.3; shapes in its work process Notes BE-3.3). Answers are
 * { success, data }; refusals { success: false, error, message, code, ...extra } (read `code`
 * from error.response.data). The PIN and private key are never sent.
 */

/** → { has_keys, version, public_key, has_backup, locked_until, has_listings } */
export async function getMyKeys() {
  const { data } = await apiClient.get("/messaging/keys/me");
  return data.data;
}

/** Turn on chat. 409 KEYS_EXIST if already on. → { version, public_key } */
export async function setupKeys(body) {
  const { data } = await apiClient.post("/messaging/keys", body);
  return data.data;
}

/** → { kdf_salt, kdf_params, locked_until }; 404 CHAT_NOT_ENABLED. */
export async function getKeyBackupParams() {
  const { data } = await apiClient.get("/messaging/keys/backup");
  return data.data;
}

/**
 * → { encrypted_private_key, version, public_key }.
 * 422 WRONG_PIN (+ attempts_left), 423 BACKUP_LOCKED (+ locked_until), 404 CHAT_NOT_ENABLED, 429.
 */
export async function unlockKeyBackup(pinCheck) {
  const { data } = await apiClient.post("/messaging/keys/backup/unlock", { pin_check: pinCheck });
  return data.data;
}

/** Lost PIN: new keys (setup body + `password`). 422 WRONG_PASSWORD. → { version, public_key } */
export async function resetKeys(body) {
  const { data } = await apiClient.post("/messaging/keys/reset", body);
  return data.data;
}

/** → { user_id, version, public_key }; 404 CHAT_NOT_ENABLED / USER_NOT_FOUND. */
export async function getPublicKey(userId) {
  const { data } = await apiClient.get(`/users/${userId}/public-key`);
  return data.data;
}

/**
 * A new conversation key version, locked for both users (after a key reset).
 * `keys`: [{ user_id, wrapped_key, user_key_version }] × 2. → { version }.
 * 409 KEYS_UP_TO_DATE / KEYS_CHANGED / NO_CONVERSATION_KEY; 422 KEY_VERSION_MISMATCH.
 */
export async function renewConversationKeys(conversationId, keys) {
  const { data } = await apiClient.post(`/conversations/${conversationId}/keys`, { keys });
  return data.data;
}

/** The refusal `code` of a messaging API error (e.g. "WRONG_PIN"), or null. */
export function errorCode(error) {
  return error?.response?.data?.code ?? null;
}
