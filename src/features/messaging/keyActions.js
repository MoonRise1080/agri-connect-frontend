/**
 * Turning on, unlocking and resetting chat (FE-3.2.4; backend BE-3.3, plan §3.11).
 * Each resolves to the identity kept in this browser: { userId, version, publicKey, privateKey }.
 * API refusals are passed on unchanged (read them with errorCode()).
 */
import { getKeyBackupParams, resetKeys, setupKeys, unlockKeyBackup } from "./api";
import { createKeysWithBackup, derivePinKeys, openBackup } from "./crypto/keys";
import { saveIdentity } from "./crypto/store";

async function keep(userId, version, publicKey, privateKey) {
  const identity = { userId, version, publicKey, privateKey };
  try {
    await saveIdentity(identity);
  } catch {
    // No IndexedDB (e.g. some private windows): the keys work until the page is reloaded,
    // then the PIN is asked again. The server side is already done, so don't fail here.
  }
  return identity;
}

/** First time: create the key pair and its PIN backup. */
export async function turnOnChat(userId, pin) {
  const { body, publicKey, privateKey } = await createKeysWithBackup(pin);
  const saved = await setupKeys(body);
  return keep(userId, saved.version, publicKey, privateKey);
}

/**
 * New browser or after logout. `params` = getKeyBackupParams() if already fetched (salt and
 * iterations); the PIN is turned into `pin_check`, which the server checks and counts.
 */
export async function unlockChat(userId, pin, params = null) {
  const { kdf_salt: salt, kdf_params: kdf } = params ?? (await getKeyBackupParams());
  const { backupKey, pinCheck } = await derivePinKeys(pin, salt, kdf.iterations);
  const backup = await unlockKeyBackup(pinCheck);
  const privateKey = await openBackup(backup.encrypted_private_key, backupKey);
  return keep(userId, backup.version, backup.public_key, privateKey);
}

/** Lost PIN: new keys and a new PIN. Past messages can't be read any more (plan §3.11). */
export async function resetChat(userId, pin, password) {
  const { body, publicKey, privateKey } = await createKeysWithBackup(pin);
  const saved = await resetKeys({ ...body, password });
  return keep(userId, saved.version, publicKey, privateKey);
}
