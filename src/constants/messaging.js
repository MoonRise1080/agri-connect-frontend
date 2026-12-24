/**
 * Messaging rules. Must match the backend's config/messaging.php (FE-3.3.0; keep them in step).
 */

// Recovery PIN (decisions E2, MQ1): digits only, at least 6. The server never sees the PIN;
// after 5 wrong tries it locks the backup for 1 hour, doubling, at most 24 hours.
export const PIN_MIN_LENGTH = 6;
export const PIN_MAX_LENGTH = 32; // browser-side cap only
export const PIN_PATTERN = /^\d+$/;
export const PIN_MAX_ATTEMPTS = 5;

// PIN → keys (plan §3.11): PBKDF2-SHA-256, ≥ 600,000 iterations, 64 bytes
// (first 32 encrypt the private key, last 32 are `pin_check`).
export const KDF_ALGORITHM = "PBKDF2";
export const KDF_HASH = "SHA-256";
export const KDF_ITERATIONS = 600000;

// Messages (E21, MQ3, E6, MQ4, E7)
export const MAX_TEXT_LENGTH = 5000;
export const EDIT_WINDOW_MINUTES = 15;
export const DELETE_FOR_EVERYONE_MINUTES = 60;
export const MAX_PINNED_CHATS = 3;
export const ONLINE_WINDOW_MINUTES = 2;
export const MESSAGES_PAGE_SIZE = 30;
export const MESSAGES_MORE_SIZE = 10; // older messages loaded per scroll up (decision SP7)
export const INBOX_PAGE_SIZE = 20;
export const INBOX_MORE_SIZE = 10; // chats loaded per scroll down (decision SP7)

// Attachments (Q6, R2, R3): checked in the browser before encrypting
export const MAX_ATTACHMENTS = 5;
export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
export const ATTACHMENT_TYPES = ["png", "jpg", "jpeg", "webp", "pdf", "doc", "docx", "xls", "xlsx"];

// The line sent with a listing card by "Contact seller → Chat" (E22)
export const CONTACT_CARD_TEXT = "Hi, I'm interested in this listing.";
