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

/*
 * Conversations and messages (backend BE-3.5, BE-3.9; shapes in its work process Notes BE-3.5).
 * Conversation: { id, role, other_user { id, name, avatar_url, district, member_since, online },
 *   last_message, last_message_at, unread_count, latest_card, pinned, muted, archived,
 *   last_read_message_id, cleared_up_to_message_id, other_last_read_message_id, key_version, keys }
 * Message: { id, conversation_id, type, sender_id, is_mine, ciphertext, iv, key_version, body, event,
 *   event_data, card, reply_to_message_id, attachments [ { id, url, size } ], edited, edited_at,
 *   deleted, created_at }
 */

/** `filter`: all (not archived) | buying | selling | archived. → { data: [Conversation], pagination } */
export async function getConversations({ search, filter, page, perPage } = {}) {
  const params = { page, per_page: perPage, filter: filter && filter !== "all" ? filter : undefined };
  if (search?.trim()) params.search = search.trim();
  const { data } = await apiClient.get("/conversations", { params });
  return { data: data.data, pagination: data.pagination };
}

/** → Conversation; 404 / 403 FORBIDDEN when it isn't yours. */
export async function getConversation(id) {
  const { data } = await apiClient.get(`/conversations/${id}`);
  return data.data;
}

/** My chat with this user → Conversation or null (creates nothing). */
export async function getConversationWith(userId) {
  const { data } = await apiClient.get(`/conversations/with/${userId}`);
  return data.data;
}

/**
 * Starts a chat with its first message (FE-3.1.5): `body` = { seller_id, keys [×2], ciphertext, iv,
 * key_version: 1, listing_type?, listing_id? }; `files` = encrypted blobs. → { conversation, message }.
 * 409 CONVERSATION_EXISTS (+ conversation_id) when the chat exists.
 */
export async function startConversation(body, files = [], options = {}) {
  const { data } = await apiClient.post("/conversations", requestBody(body, files), options);
  return data.data;
}

/**
 * One page of messages, **newest first** (E17). At most one of `before` / `after` / `around`.
 * → { data: [Message], meta: { has_more_before, has_more_after }, conversation }
 * `conversation` is the thread's Conversation (backend SP1/BE-6.2), carried by every page; its
 * inbox-only fields are empty there (`last_message: null`, `latest_card: null`, `unread_count: 0`,
 * SP3), which the open thread never reads — so opening a chat takes this one request (FE-6.1).
 */
export async function getMessages(conversationId, { before, after, around, limit } = {}) {
  const { data } = await apiClient.get(`/conversations/${conversationId}/messages`, {
    params: { before, after, around, limit },
  });
  return { data: data.data, meta: data.meta, conversation: data.conversation };
}

/** Messages edited or deleted for everyone since `since` (ISO). → { data: [Message], server_time } */
export async function getMessageChanges(conversationId, since) {
  const { data } = await apiClient.get(`/conversations/${conversationId}/messages/changes`, { params: { since } });
  return { data: data.data, server_time: data.server_time };
}

/**
 * `body` = { ciphertext, iv, key_version, listing_type?, listing_id?, reply_to_message_id? };
 * `files` = encrypted blobs (multipart then). `options.onUploadProgress` as in axios. → Message.
 * 409 KEY_VERSION_OUTDATED → reload the chat's keys and encrypt again.
 */
export async function sendMessage(conversationId, body, files = [], options = {}) {
  const { data } = await apiClient.post(`/conversations/${conversationId}/messages`, requestBody(body, files), options);
  return data.data;
}

/** Edit a text message: { ciphertext, iv, key_version }. → Message. */
export async function editMessage(messageId, body) {
  const { data } = await apiClient.patch(`/messages/${messageId}`, body);
  return data.data;
}

/** `scope`: "me" (→ null) | "everyone" (→ the deleted Message). */
export async function deleteMessage(messageId, scope) {
  const { data } = await apiClient.delete(`/messages/${messageId}`, { params: { for: scope } });
  return data.data;
}

/** → { last_read_message_id, unread_count }; the read point never moves backwards. */
export async function markRead(conversationId, lastReadMessageId) {
  const { data } = await apiClient.post(`/conversations/${conversationId}/read`, {
    last_read_message_id: lastReadMessageId,
  });
  return data.data;
}

/** `state`: { pinned?, muted?, archived? } → Conversation; 422 PIN_LIMIT (3 pinned chats). */
export async function setConversationState(conversationId, state) {
  const { data } = await apiClient.patch(`/conversations/${conversationId}/state`, state);
  return data.data;
}

/** Delete the chat for me (E4). → { wiped } */
export async function deleteConversation(conversationId) {
  const { data } = await apiClient.delete(`/conversations/${conversationId}`);
  return data.data;
}

/** The navbar badge (muted and deleted chats not counted). → number */
export async function getUnreadCount() {
  const { data } = await apiClient.get("/messages/unread-count");
  return data.data.unread_count;
}

/**
 * Downloads an encrypted attachment (FE-3.6.8) from its file host (Cloudinary, `attachment.url`).
 * The one request that doesn't go through apiClient: the host isn't our API, and it must never get
 * the login token. No cookies and no referrer are sent. → ArrayBuffer (still encrypted)
 */
export async function downloadAttachment(url) {
  if (!/^https?:\/\//i.test(url ?? "")) throw new Error("Bad attachment address");
  const response = await fetch(url, { credentials: "omit", referrerPolicy: "no-referrer", cache: "force-cache" });
  if (!response.ok) throw Object.assign(new Error(`Download failed (${response.status})`), { status: response.status });
  return response.arrayBuffer();
}

/**
 * JSON without empty fields, or multipart when there are files. Files go up as "file-N": the real
 * names are only inside the encrypted content.
 */
function requestBody(body, files) {
  const fields = Object.fromEntries(Object.entries(body).filter(([, value]) => value !== null && value !== undefined));
  if (!files.length) return fields;

  const form = new FormData();
  Object.entries(fields).forEach(([name, value]) => {
    if (Array.isArray(value)) {
      value.forEach((item, i) =>
        Object.entries(item).forEach(([key, part]) => form.append(`${name}[${i}][${key}]`, part)),
      );
    } else {
      form.append(name, value);
    }
  });
  files.forEach((blob, i) => form.append("files[]", blob, `file-${i + 1}`));
  return form;
}

/** The refusal `code` of a messaging API error (e.g. "WRONG_PIN"), or null. */
export function errorCode(error) {
  return error?.response?.data?.code ?? null;
}
