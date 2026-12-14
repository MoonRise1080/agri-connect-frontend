/**
 * The one-line preview of a chat's last message in the contact list (FE-3.4.3; plan §3.2
 * "Contact list"). `message` is opened (messageContent.js); `t` from useI18n().
 * → { text, mine, muted (true for "deleted" / "can't be read" / "no messages", shown in italics) }
 */
export function previewOf(message, otherName, t) {
  if (!message) return { text: t("messages.noMessages"), mine: false, muted: true };
  const mine = Boolean(message.is_mine);
  if (message.deleted) {
    return {
      text: mine ? t("messages.deletedMine") : t("messages.deletedOther").replace("{name}", otherName),
      mine: false,
      muted: true,
    };
  }
  if (message.type === "system") return { text: message.body ?? "", mine: false, muted: true };
  if (message.unreadable) return { text: t("messages.unreadable"), mine, muted: true };

  const text = (message.text ?? "").replace(/\s+/g, " ").trim();
  if (text) return { text, mine, muted: false };

  const files = message.files ?? [];
  if (files.length) {
    const images = files.every((f) => f.mime?.startsWith("image/"));
    const one = images ? t("messages.photo") : files[0].name || t("messages.file");
    const many = (images ? t("messages.photos") : t("messages.files")).replace("{count}", files.length);
    return { text: `📎 ${files.length === 1 ? one : many}`, mine, muted: false };
  }
  if (message.card?.snapshot?.title) return { text: message.card.snapshot.title, mine, muted: false };
  return { text: "", mine, muted: false };
}
