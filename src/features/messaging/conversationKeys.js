/**
 * Conversation keys (FE-3.2.5; backend BE-3.3.6, BE-3.5, plan §3.11).
 *
 * A conversation from the API carries `key_version` (the current version) and `keys`: my locked
 * copies, [{ version, wrapped_key, user_key_version }]. A copy can only be unlocked with my key
 * pair of `user_key_version`, and this browser only has my current pair (`identity`).
 *
 * After a key reset (mine or the other person's) the chat needs a new key version, locked for
 * both of us with our current key pairs. Who renews it:
 *  - me, when my newest copy is locked for an older key pair of mine (I reset; needsRenewal());
 *  - me, when the other person reset (the chat shows their "security key changed" line): call
 *    renewConversationKey() once; KEYS_UP_TO_DATE means they already did it.
 * Either participant may renew; the backend refuses when nothing is outdated.
 */
import { errorCode, getPublicKey, renewConversationKeys } from "./api";
import { newConversationKey, unwrapConversationKey, wrapConversationKey } from "./crypto/keys";
import { getConversationKey, saveConversationKey } from "./crypto/store";

/**
 * The conversation key for `version` (default: the current one), or null when this browser can't
 * unlock it (locked for an older key pair: messages from before a reset). Unlocked keys are kept
 * in IndexedDB.
 */
export async function conversationKey(identity, conversation, version = conversation.key_version) {
  if (!version) return null;

  const cached = await getConversationKey(identity.userId, conversation.id, version);
  if (cached) return cached;

  const copy = conversation.keys?.find((key) => key.version === version);
  if (!copy || copy.user_key_version !== identity.version) return null;

  try {
    const key = await unwrapConversationKey(copy.wrapped_key, identity.privateKey);
    await saveConversationKey(identity.userId, conversation.id, version, key);
    return key;
  } catch {
    return null; // not locked for this key pair after all
  }
}

/** True when my newest copy of the chat key is locked for an older key pair of mine (I reset). */
export function needsRenewal(identity, conversation) {
  const newest = conversation.keys?.find((key) => key.version === conversation.key_version);
  return !newest || newest.user_key_version < identity.version;
}

/** Locks a new key's raw bytes for me and for the other user (their current public key). */
async function lockForBoth(identity, otherId) {
  const other = await getPublicKey(otherId);
  const { raw, key } = await newConversationKey();
  try {
    const keys = [
      { user_id: identity.userId, wrapped_key: await wrapConversationKey(raw, identity.publicKey), user_key_version: identity.version },
      { user_id: other.user_id, wrapped_key: await wrapConversationKey(raw, other.public_key), user_key_version: other.version },
    ];
    return { key, keys };
  } finally {
    raw.fill(0);
  }
}

/**
 * Renews the chat key after a reset. Resolves to the new version, or null when nothing needed
 * renewing or the other person renewed it at the same moment (reload the conversation either way).
 * Other refusals (e.g. the other user turned chat off) are passed on.
 */
export async function renewConversationKey(identity, conversation) {
  const { key, keys } = await lockForBoth(identity, conversation.other_user.id);
  try {
    const { version } = await renewConversationKeys(conversation.id, keys);
    await saveConversationKey(identity.userId, conversation.id, version, key);
    return version;
  } catch (error) {
    if (["KEYS_UP_TO_DATE", "KEYS_CHANGED", "KEY_VERSION_MISMATCH"].includes(errorCode(error))) return null;
    throw error;
  }
}

/**
 * The first key of a new chat with `otherId` (version 1), for `POST /conversations` (FE-3.1.5).
 * → { key (to encrypt the first message), keys (the request's `keys`) }.
 * After the chat is created, keep the key with rememberConversationKey().
 */
export function firstConversationKey(identity, otherId) {
  return lockForBoth(identity, otherId);
}

export function rememberConversationKey(identity, conversationId, version, key) {
  return saveConversationKey(identity.userId, conversationId, version, key);
}
