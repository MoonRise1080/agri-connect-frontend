import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import LanguageProvider from "@/i18n/LanguageProvider";
import MessageBubble from "@/features/messaging/components/MessageBubble";

const otherMessage = {
  id: 20,
  conversation_id: 7,
  type: "text",
  sender_id: 2,
  is_mine: false,
  text: "This is not allowed",
  files: [],
  card: null,
  reply_to_message_id: null,
  deleted: false,
  unreadable: false,
  edited: false,
  created_at: "2026-12-24T10:00:00.000Z",
};

function view(message = otherMessage, props = {}) {
  return (
    <LanguageProvider>
      <MessageBubble
        message={message}
        otherName="Karim"
        myId={1}
        onDelete={vi.fn()}
        onReport={vi.fn()}
        {...props}
      />
    </LanguageProvider>
  );
}

function openMenu() {
  fireEvent.keyDown(screen.getByRole("button", { name: "Message options" }), { key: "Enter" });
}

describe("FE-5.2 Report message in the message menu", () => {
  it("offers Report message on the other person's message and passes that message to onReport", async () => {
    const onReport = vi.fn();
    const onDelete = vi.fn();
    render(view(otherMessage, { onReport, onDelete }));

    openMenu();
    const item = await screen.findByRole("menuitem", { name: "Report message" });
    expect(screen.getByRole("menuitem", { name: "Delete" })).toBeTruthy();
    fireEvent.click(item);

    expect(onReport).toHaveBeenCalledTimes(1);
    expect(onReport).toHaveBeenCalledWith(otherMessage);
    expect(onDelete).not.toHaveBeenCalled();
  });

  it("offers Report message on an attachment-only message from the other person, alongside Delete", async () => {
    const attachment = {
      ...otherMessage,
      id: 21,
      type: "attachment",
      text: "",
      files: [{ id: 3, name: "doc.pdf", mime: "application/pdf", size: 2048, plainSize: 2048 }],
    };
    const onReport = vi.fn();
    render(view(attachment, { onReport, onReply: vi.fn(), onEdit: vi.fn() }));

    openMenu();
    expect(await screen.findByRole("menuitem", { name: "Report message" })).toBeTruthy();
    // No text to copy, no edit for attachment messages.
    expect(screen.queryByRole("menuitem", { name: "Copy text" })).toBeNull();
    expect(screen.queryByRole("menuitem", { name: "Edit" })).toBeNull();
    fireEvent.click(screen.getByRole("menuitem", { name: "Report message" }));
    expect(onReport).toHaveBeenCalledWith(attachment);
  });

  it("offers the report action only when a report handler is given", async () => {
    render(view(otherMessage, { onReport: undefined }));

    openMenu();
    expect(await screen.findByRole("menuitem", { name: "Delete" })).toBeTruthy();
    expect(screen.queryByRole("menuitem", { name: "Report message" })).toBeNull();
  });

  it("does not offer Report message on my own message", async () => {
    render(view({ ...otherMessage, is_mine: true, sender_id: 1 }));

    openMenu();
    expect(await screen.findByRole("menuitem", { name: "Delete" })).toBeTruthy();
    expect(screen.queryByRole("menuitem", { name: "Report message" })).toBeNull();
  });

  it("does not offer Report message on a message that can't be read on this device", async () => {
    render(view({ ...otherMessage, text: null, unreadable: true }));

    openMenu();
    expect(await screen.findByRole("menuitem", { name: "Delete" })).toBeTruthy();
    expect(screen.queryByRole("menuitem", { name: "Report message" })).toBeNull();
    expect(screen.queryByRole("menuitem", { name: "Copy text" })).toBeNull();
  });

  it("does not offer Report message on a message deleted for everyone", async () => {
    render(view({ ...otherMessage, deleted: true, text: null, files: [] }));

    openMenu();
    expect(await screen.findByRole("menuitem", { name: "Delete" })).toBeTruthy();
    expect(screen.queryByRole("menuitem", { name: "Report message" })).toBeNull();
    expect(screen.queryByRole("menuitem", { name: "Copy text" })).toBeNull();
  });

  it("shows no message menu at all for system lines and unsent local messages", () => {
    const { rerender } = render(
      view({ ...otherMessage, id: 30, type: "system", body: "Karim's security key changed.", event: "key_changed" })
    );
    expect(screen.queryByRole("button", { name: "Message options" })).toBeNull();

    rerender(view({ ...otherMessage, id: undefined, localId: "local-1", is_mine: true, sender_id: 1, status: "sending" }));
    expect(screen.queryByRole("button", { name: "Message options" })).toBeNull();
  });
});
