/**
 * Messaging keys (FE-3.2.1; backend plan §3.11, decisions E1, E2, MQ1). Web Crypto API only.
 *
 * - Each user has an ECDH P-256 key pair. The public key is sent as base64 of the raw point
 *   (65 bytes). The private key is kept in the browser as a non-extractable CryptoKey.
 * - Backup: PBKDF2-SHA-256(PIN, 16-byte salt, iterations) → 64 bytes. The first 32 are an AES-GCM
 *   key that encrypts the private key (PKCS#8); the last 32 are `pin_check`, which the server
 *   compares (as an HMAC) to count wrong PINs. `encrypted_private_key` = base64(iv ‖ ciphertext).
 * - Each conversation has a random AES-256-GCM key, locked for each participant with their public
 *   key: ECDH with a one-time key pair → HKDF-SHA-256 → AES-GCM.
 *   `wrapped_key` = base64(one-time public key (65) ‖ iv (12) ‖ ciphertext (48)).
 *
 * The PIN and the private key never leave the browser.
 */
import { KDF_ALGORITHM, KDF_HASH, KDF_ITERATIONS } from "../../../constants/messaging.js";
import { concatBytes, fromBase64, randomBytes, toBase64, utf8 } from "./encoding.js";

const CURVE = { name: "ECDH", namedCurve: "P-256" };
const IV_BYTES = 12;
const SALT_BYTES = 16;
const POINT_BYTES = 65; // uncompressed P-256 public key
const WRAP_INFO = utf8.encode("agriconnect/conversation-key/v1");

/** A new key pair. The private key is extractable only so it can be backed up once. */
export async function generateKeyPair() {
  return crypto.subtle.generateKey(CURVE, true, ["deriveBits"]);
}

export async function exportPublicKey(publicKey) {
  return toBase64(await crypto.subtle.exportKey("raw", publicKey));
}

function importPublicKey(base64) {
  return crypto.subtle.importKey("raw", fromBase64(base64), CURVE, false, []);
}

function importPrivateKey(pkcs8) {
  // Not extractable: the page can use it but never read it out again.
  return crypto.subtle.importKey("pkcs8", pkcs8, CURVE, false, ["deriveBits"]);
}

/**
 * PIN → { backupKey (AES-GCM), pinCheck (base64) }. Slow on purpose (≥ 600,000 iterations):
 * about a second on a phone.
 */
export async function derivePinKeys(pin, saltBase64, iterations = KDF_ITERATIONS) {
  const material = await crypto.subtle.importKey("raw", utf8.encode(pin), KDF_ALGORITHM, false, ["deriveBits"]);
  const bits = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: KDF_ALGORITHM, hash: KDF_HASH, salt: fromBase64(saltBase64), iterations },
      material,
      512,
    ),
  );
  const backupKey = await crypto.subtle.importKey("raw", bits.slice(0, 32), "AES-GCM", false, ["encrypt", "decrypt"]);
  return { backupKey, pinCheck: toBase64(bits.slice(32)) };
}

/**
 * Turning on chat (or resetting it): a new key pair and its PIN backup.
 * Returns the request body for `POST /messaging/keys` (or `/reset`, plus the password) and the keys
 * to keep in this browser.
 */
export async function createKeysWithBackup(pin, iterations = KDF_ITERATIONS) {
  const pair = await generateKeyPair();
  const publicKey = await exportPublicKey(pair.publicKey);
  const pkcs8 = new Uint8Array(await crypto.subtle.exportKey("pkcs8", pair.privateKey));

  const salt = toBase64(randomBytes(SALT_BYTES));
  const { backupKey, pinCheck } = await derivePinKeys(pin, salt, iterations);
  const iv = randomBytes(IV_BYTES);
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, backupKey, pkcs8));

  const privateKey = await importPrivateKey(pkcs8);
  pkcs8.fill(0);

  return {
    body: {
      public_key: publicKey,
      encrypted_private_key: toBase64(concatBytes(iv, sealed)),
      kdf_salt: salt,
      kdf_params: { algorithm: KDF_ALGORITHM, hash: KDF_HASH, iterations },
      pin_check: pinCheck,
    },
    publicKey,
    privateKey,
  };
}

/**
 * Unlocking on a new browser: after the server accepted `pin_check` (from derivePinKeys), decrypt
 * the returned `encrypted_private_key` with the same `backupKey`. Returns the non-extractable key.
 */
export async function openBackup(encryptedPrivateKey, backupKey) {
  const bytes = fromBase64(encryptedPrivateKey);
  const pkcs8 = new Uint8Array(
    await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: bytes.slice(0, IV_BYTES) },
      backupKey,
      bytes.slice(IV_BYTES),
    ),
  );
  try {
    return await importPrivateKey(pkcs8);
  } finally {
    pkcs8.fill(0);
  }
}

/** A new conversation key: the CryptoKey to use here, and its raw bytes to lock for both users. */
export async function newConversationKey() {
  const raw = randomBytes(32);
  const key = await importConversationKey(raw);
  return { raw, key };
}

function importConversationKey(raw) {
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}

/** AES-GCM key for locking a conversation key, from ECDH between `privateKey` and `publicKey`. */
async function lockingKey(privateKey, publicKey) {
  const shared = await crypto.subtle.deriveBits({ name: "ECDH", public: publicKey }, privateKey, 256);
  const hkdf = await crypto.subtle.importKey("raw", shared, "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt: new Uint8Array(32), info: WRAP_INFO },
    hkdf,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

/** Locks a conversation key's raw bytes for the owner of `recipientPublicKey` (base64). */
export async function wrapConversationKey(raw, recipientPublicKey) {
  const oneTime = await generateKeyPair();
  const key = await lockingKey(oneTime.privateKey, await importPublicKey(recipientPublicKey));
  const iv = randomBytes(IV_BYTES);
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, raw));
  const oneTimePublic = new Uint8Array(await crypto.subtle.exportKey("raw", oneTime.publicKey));
  return toBase64(concatBytes(oneTimePublic, iv, sealed));
}

/** Unlocks a `wrapped_key` with my private key. Rejects if it wasn't locked for this key. */
export async function unwrapConversationKey(wrappedKey, privateKey) {
  const bytes = fromBase64(wrappedKey);
  const oneTimePublic = await crypto.subtle.importKey("raw", bytes.slice(0, POINT_BYTES), CURVE, false, []);
  const key = await lockingKey(privateKey, oneTimePublic);
  const raw = new Uint8Array(
    await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: bytes.slice(POINT_BYTES, POINT_BYTES + IV_BYTES) },
      key,
      bytes.slice(POINT_BYTES + IV_BYTES),
    ),
  );
  try {
    return await importConversationKey(raw);
  } finally {
    raw.fill(0);
  }
}
