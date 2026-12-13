/**
 * "The unread count may have changed" (a chat was read, deleted or muted): useUnreadCount listens
 * and asks the API again at once instead of waiting for its next poll.
 */
const listeners = new Set();

export function notifyUnreadChanged() {
  listeners.forEach((listener) => listener());
}

export function onUnreadChanged(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
