/**
 * Message content in the browser (FE-3.3; plan §3.2 "Encryption", cipher.js for the format).
 *
 * The API returns encrypted messages. openMessage() turns one into what the UI shows:
 * the API fields plus
 *   text        the message text ("" when there is none; null for system / deleted / unreadable)
 *   files       [{ id, url, size, name, mime, plainSize, width, height, key, iv }]: the API's
 *               attachments joined with their entries in the encrypted content (by position)
 *   unreadable  true when this browser has no key for it (sent before a key reset) or it fails
 *               to decrypt (changed on the way)
 * Messages sent from this browser also carry `status` ("sending" | "sent" | "failed"), see useMessages.
 */
import { decryptContent, encryptContent, encryptFile } from "./crypto/cipher";
import { conversationKey } from "./conversationKeys";

/**
 * Unlocked conversation keys of one user, kept in memory as well (IndexedDB has them too).
 * Missing keys aren't remembered: a reloaded conversation may bring the copy that was missing.
 */
export function createKeyRing(identity) {
  const keys = new Map();
  return {
    identity,
    async get(conversation, version = conversation.key_version) {
      const id = `${conversation.id}:${version}`;
      if (keys.has(id)) return keys.get(id);
      const key = await conversationKey(identity, conversation, version);
      if (key) keys.set(id, key);
      return key;
    },
    remember(conversationId, version, key) {
      keys.set(`${conversationId}:${version}`, key);
    },
  };
}

/** The API message plus `text`, `files` and `unreadable` (see above). Never throws. */
export async function openMessage(ring, conversation, message) {
  const opened = { ...message, text: null, files: [], unreadable: false };
  if (message.type === "system" || message.deleted || !message.ciphertext) return opened;

  try {
    const key = await ring.get(conversation, message.key_version);
    if (!key) return { ...opened, unreadable: true };
    return withContent(opened, await decryptContent(key, message));
  } catch {
    return { ...opened, unreadable: true };
  }
}

/** Opens several messages of one chat (in parallel). */
export function openMessages(ring, conversation, messages) {
  return Promise.all(messages.map((message) => openMessage(ring, conversation, message)));
}

/** Fills `text` and `files` from decrypted content. Only known fields are taken from it. */
export function withContent(message, content) {
  const entries = Array.isArray(content?.attachments) ? content.attachments : [];
  return {
    ...message,
    text: typeof content?.text === "string" ? content.text : "",
    files: (message.attachments ?? []).map((attachment, i) => fileEntry(attachment, entries[i])),
  };
}

function fileEntry(attachment, entry = {}) {
  const pick = (value, type) => (typeof value === type ? value : null);
  return {
    id: attachment.id,
    url: attachment.url,
    size: attachment.size,
    name: pick(entry.name, "string") ?? "file",
    mime: pick(entry.mime, "string") ?? "application/octet-stream",
    plainSize: pick(entry.size, "number"),
    width: pick(entry.width, "number"),
    height: pick(entry.height, "number"),
    key: pick(entry.key, "string"),
    iv: pick(entry.iv, "string"),
  };
}

/**
 * Encrypts a message for sending. `files`: File objects, or { file, width, height } for images.
 * → { ciphertext, iv, blobs (upload as files[]), content (the plain content, to show the
 *   message without decrypting it again) }
 */
export async function sealMessage(key, { text = "", files = [] }) {
  const attachments = [];
  const blobs = [];
  for (const item of files) {
    const file = item instanceof Blob ? item : item.file;
    const { blob, key: fileKey, iv } = await encryptFile(file);
    blobs.push(blob);
    attachments.push({
      key: fileKey,
      iv,
      name: file.name ?? "file",
      mime: file.type || "application/octet-stream",
      size: file.size,
      ...(item.width && item.height ? { width: item.width, height: item.height } : {}),
    });
  }
  const content = { text, attachments };
  const { ciphertext, iv } = await encryptContent(key, content);
  return { ciphertext, iv, blobs, content };
}

/** The search record of a message (useMessageSearch), or null when there is nothing to search. */
export function searchRecord(message) {
  if (!message.id || message.text === null || message.unreadable) return null;
  const fileNames = message.files.map((file) => file.name).filter(Boolean);
  if (!message.text && !fileNames.length) return null;
  return {
    id: message.id,
    conversationId: message.conversation_id,
    senderId: message.sender_id,
    mine: Boolean(message.is_mine),
    text: message.text,
    fileNames,
    createdAt: message.created_at,
  };
}
