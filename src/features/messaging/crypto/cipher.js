/**
 * Encrypting message content and files (FE-3.2.2; backend plan §3.3, §3.6, decision E1).
 * AES-GCM with a fresh random 12-byte IV every time.
 *
 * Message content is JSON, encrypted with the conversation key:
 *   { text, attachments: [ { key, iv, name, mime, size, width?, height? } ] }
 * attachments[i] belongs to the message's i-th file (`attachments` in the API, by id).
 * Each file has its own random key; the key and IV travel inside the encrypted content.
 */
import { fromBase64, randomBytes, toBase64, utf8 } from "./encoding.js";

const IV_BYTES = 12;

/** → { ciphertext, iv } (base64), for `POST …/messages` together with the key version. */
export async function encryptContent(conversationKey, content) {
  const iv = randomBytes(IV_BYTES);
  const sealed = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    conversationKey,
    utf8.encode(JSON.stringify(content)),
  );
  return { ciphertext: toBase64(sealed), iv: toBase64(iv) };
}

/** The content object back. Rejects if the key is wrong or the data was changed. */
export async function decryptContent(conversationKey, { ciphertext, iv }) {
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(iv) }, conversationKey, fromBase64(ciphertext));
  return JSON.parse(utf8.decode(plain));
}

/**
 * Encrypts one file (File, Blob or ArrayBuffer) with its own key.
 * → { blob (to upload as files[]), key, iv (base64, for the content's attachment entry) }
 */
export async function encryptFile(file) {
  const bytes = file instanceof ArrayBuffer ? file : await file.arrayBuffer();
  const raw = randomBytes(32);
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt"]);
  const iv = randomBytes(IV_BYTES);
  const sealed = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, bytes);
  const result = {
    blob: new Blob([sealed], { type: "application/octet-stream" }),
    key: toBase64(raw),
    iv: toBase64(iv),
  };
  raw.fill(0);
  return result;
}

/** Decrypts a downloaded file (ArrayBuffer) with the key and IV from the message content. */
export async function decryptFile(encrypted, keyBase64, ivBase64) {
  const key = await crypto.subtle.importKey("raw", fromBase64(keyBase64), "AES-GCM", false, ["decrypt"]);
  return crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(ivBase64) }, key, encrypted);
}
