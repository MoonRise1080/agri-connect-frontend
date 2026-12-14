import { createContext, useContext } from "react";

export const MessagingKeysContext = createContext(null);

/** `requestKeys()` rejects with this code when the user closes the PIN dialog or logs out. */
export const KEYS_CANCELLED = "KEYS_CANCELLED";
/** `requestKeys()` rejects with this code when the chat settings couldn't be loaded. */
export const KEYS_UNAVAILABLE = "KEYS_UNAVAILABLE";

/**
 * Chat keys for the logged-in user (FE-3.2.4). Inside <MessagingKeysProvider>.
 * - `status`: "idle" (logged out) | "loading" | "error" | "off" (chat not turned on) |
 *   "locked" (turned on, but this browser needs the PIN) | "ready"
 * - `info`: GET /messaging/keys/me ({ has_keys, version, has_listings, locked_until, … })
 * - `identity`: { userId, version, publicKey, privateKey } when ready
 * - `requestKeys({ reason })` → Promise<identity>: opens the setup or PIN dialog when needed.
 *   Call it before anything that encrypts or decrypts (Messages, Chat).
 * - `openChatSetup()`: the seller prompt's "Turn on chat" (MQ2).
 * - `offerChatSetup()`: after a listing is created; opens the setup dialog if chat is off.
 */
export function useMessagingKeys() {
  const context = useContext(MessagingKeysContext);
  if (!context) {
    throw new Error("useMessagingKeys must be used inside <MessagingKeysProvider>");
  }
  return context;
}
