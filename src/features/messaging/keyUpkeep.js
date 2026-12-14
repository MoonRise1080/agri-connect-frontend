/**
 * Keeping a chat's key usable after a key reset (FE-3.2.5, used by the FE-3.3 hooks).
 *
 * - I reset (here or elsewhere): my copy of the current chat key is locked for my old key pair, so
 *   this browser can't use it. needsRenewal() sees that; we make a new key version for both.
 * - The other person reset: their copy is locked for their old pair. The chat shows their
 *   "security key changed" line (system message, event `key_changed`); we try one renewal per such
 *   line (remembered in IndexedDB), and the backend answers KEYS_UP_TO_DATE if they already did it.
 * A renewal is a write (POST /conversations/{id}/keys), so it only happens when needed.
 */
import { getConversation } from "./api";
import { needsRenewal, renewConversationKey } from "./conversationKeys";
import { getMeta, setMeta } from "./crypto/store";

const renewing = new Map(); // conversation id → promise, so two hooks don't renew at once

/** The conversation, renewed and reloaded first when my copy of its key is outdated. */
export async function upToDateConversation(identity, conversation) {
  if (!conversation.key_version || !needsRenewal(identity, conversation)) return conversation;
  return renewOnce(identity, conversation);
}

/**
 * After new messages arrive: renews once for the other person's newest "security key changed"
 * line. Resolves to the reloaded conversation when a renewal happened, else null.
 */
export async function answerKeyChange(identity, conversation, messages) {
  const change = messages
    .filter((m) => m.type === "system" && m.event === "key_changed" && m.event_data?.user_id !== identity.userId)
    .reduce((newest, m) => (!newest || m.id > newest.id ? m : newest), null);
  if (!change) return null;

  const key = `keyChange:${conversation.id}`;
  const handled = (await getMeta(identity.userId, key).catch(() => 0)) ?? 0;
  if (change.id <= handled) return null;
  await setMeta(identity.userId, key, change.id).catch(() => {});
  return renewOnce(identity, conversation);
}

function renewOnce(identity, conversation) {
  const id = conversation.id;
  if (!renewing.has(id)) {
    const work = (async () => {
      try {
        await renewConversationKey(identity, conversation); // null: nothing to do / done by them
      } catch {
        // e.g. the other person turned chat off: old keys still read old messages
      }
      return getConversation(id);
    })().finally(() => renewing.delete(id));
    renewing.set(id, work);
  }
  return renewing.get(id);
}
