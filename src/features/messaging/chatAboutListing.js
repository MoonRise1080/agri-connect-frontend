/**
 * "Contact seller → Chat" (FE-3.1.5; decision E22, plan §3.1): send the listing card with the
 * fixed line at once, in the pair's chat (made now if there is none), and return the chat's id.
 * Nothing is sent when the chat's newest card (`latest_card`, backend BE-3.9) is already this
 * listing: the chat just opens.
 *
 * Needs my chat keys (`identity`; call requestKeys() first). The text is encrypted like any message;
 * the card itself (listing type and id) isn't (E1: the server makes its snapshot).
 */
import { CONTACT_CARD_TEXT } from "@/constants/messaging";
import {
  errorCode,
  getConversation,
  getConversationWith,
  sendMessage,
  startConversation,
} from "./api";
import { conversationKey, firstConversationKey, rememberConversationKey } from "./conversationKeys";
import { encryptContent } from "./crypto/cipher";
import { upToDateConversation } from "./keyUpkeep";

/** → the conversation id. Rejects with the API error, or { code: "NO_KEY" } if the chat key can't be used. */
export async function chatAboutListing(identity, { sellerId, listingType, listingId }) {
  const card = { listing_type: listingType, listing_id: listingId };
  const existing = await getConversationWith(sellerId);
  if (existing) return sendCard(identity, existing, card);

  try {
    return await startChat(identity, sellerId, card);
  } catch (error) {
    if (errorCode(error) !== "CONVERSATION_EXISTS") throw error;
    // Made meanwhile (another tab, or the seller at the same moment): use it
    const id = error.response.data.conversation_id;
    const conversation = id ? await getConversation(id) : await getConversationWith(sellerId);
    if (!conversation) throw error;
    return sendCard(identity, conversation, card);
  }
}

async function startChat(identity, sellerId, card) {
  const { key, keys } = await firstConversationKey(identity, sellerId);
  const { ciphertext, iv } = await encryptContent(key, { text: CONTACT_CARD_TEXT, attachments: [] });
  const { conversation } = await startConversation({ seller_id: sellerId, keys, ciphertext, iv, key_version: 1, ...card });
  await rememberConversationKey(identity, conversation.id, 1, key).catch(() => {});
  return conversation.id;
}

async function sendCard(identity, conversation, card) {
  const latest = conversation.latest_card;
  if (latest && latest.listing_type === card.listing_type && Number(latest.listing_id) === Number(card.listing_id)) {
    return conversation.id; // the chat's newest card is this listing already
  }

  const attempt = async (current) => {
    const key = await conversationKey(identity, current);
    if (!key) throw Object.assign(new Error("No usable chat key"), { code: "NO_KEY" });
    const { ciphertext, iv } = await encryptContent(key, { text: CONTACT_CARD_TEXT, attachments: [] });
    await sendMessage(current.id, { ciphertext, iv, key_version: current.key_version, ...card });
  };

  const current = await upToDateConversation(identity, conversation);
  try {
    await attempt(current);
  } catch (error) {
    // The key was renewed meanwhile (a reset): reload it and try once more
    if (errorCode(error) !== "KEY_VERSION_OUTDATED") throw error;
    await attempt(await upToDateConversation(identity, await getConversation(conversation.id)));
  }
  return conversation.id;
}
