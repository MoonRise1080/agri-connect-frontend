/**
 * What the thread shows between and on messages (FE-3.5; plan §3.2 "Times in the chat", "Deleting").
 */
import { DELETE_FOR_EVERYONE_MINUTES, EDIT_WINDOW_MINUTES } from "@/constants/messaging";

const GAP_MS = 15 * 60 * 1000; // E5: a time line only after more than 15 minutes

const sameDay = (a, b) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/**
 * The thread's rows, oldest first: each message, with a separator before it when
 * - it's the first message shown, or the day changed (MQ5): `{ kind: "day", at }` (date and time);
 * - more than 15 minutes passed since the previous message (E5): `{ kind: "time", at }`.
 * Bubbles show no time of their own.
 */
export function threadRows(messages) {
  const rows = [];
  let previous = null;
  for (const message of messages) {
    const at = new Date(message.created_at);
    const key = rowKey(message);
    if (!previous || !sameDay(previous, at)) rows.push({ kind: "day", at: message.created_at, key: `day-${key}` });
    else if (at - previous > GAP_MS) rows.push({ kind: "time", at: message.created_at, key: `time-${key}` });
    rows.push({ kind: "message", message, key });
    previous = at;
  }
  return rows;
}

/** A stable key for a message: its id, or the local id while it's being sent. */
export function rowKey(message) {
  return message.id ? `m${message.id}` : message.localId;
}

const minutesSince = (value, now) => (now - new Date(value).getTime()) / 60000;

/** Edit: my own plain text message (cards count: their text is plain), within 15 minutes (MQ3, E15). */
export function canEdit(message, now = Date.now()) {
  return (
    Boolean(message.id) &&
    message.is_mine &&
    message.type === "text" &&
    !message.deleted &&
    !message.unreadable &&
    minutesSince(message.created_at, now) < EDIT_WINDOW_MINUTES
  );
}

/** Delete for everyone: my own message, within 60 minutes (E6). */
export function canDeleteForEveryone(message, now = Date.now()) {
  return (
    Boolean(message.id) &&
    message.is_mine &&
    !message.deleted &&
    minutesSince(message.created_at, now) < DELETE_FOR_EVERYONE_MINUTES
  );
}

/** Reply: any sent message that isn't deleted, unreadable or a system line (E16). */
export function canReply(message) {
  return Boolean(message.id) && message.type !== "system" && !message.deleted && !message.unreadable;
}

/**
 * Report message (FE-5.2.1; MOD1): the other person's readable, visible message — not mine, a
 * system line, deleted for everyone, unreadable on this device (the browser has no text to
 * share) or a local message still being sent. Hidden/cleared messages aren't in the thread (the
 * API leaves them out; deleting for me removes it here).
 */
export function canReportMessage(message, myId) {
  return (
    Boolean(message.id) &&
    !message.is_mine &&
    message.sender_id !== myId &&
    message.type !== "system" &&
    !message.deleted &&
    !message.unreadable
  );
}
