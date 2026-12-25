import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import LanguageProvider from "@/i18n/LanguageProvider";
import MessageThread from "@/features/messaging/components/MessageThread";
import { submitReport } from "@/features/moderation/api";

vi.mock("@/features/moderation/api", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, submitReport: vi.fn() };
});

const PRIVACY_NOTE = "The text of this message will be shared with our moderation team for review.";

const incoming = {
  id: 41,
  conversation_id: 3,
  type: "text",
  sender_id: 2,
  is_mine: false,
  text: "Buy my fertilizer or I'll post your number everywhere",
  files: [],
  card: null,
  reply_to_message_id: null,
  deleted: false,
  unreadable: false,
  edited: false,
  created_at: "2026-12-24T10:00:00.000Z",
};

function threadWith(messages) {
  return {
    messages,
    conversation: { other_last_read_message_id: null },
    hasMoreBefore: false,
    hasMoreAfter: false,
    loadingOlder: false,
    loadingNewer: false,
    loadOlder: vi.fn(),
    loadNewer: vi.fn(),
    retry: vi.fn(),
    discard: vi.fn(),
    remove: vi.fn(),
    jumpTo: vi.fn(),
  };
}

function renderThread(messages) {
  return render(
    <LanguageProvider>
      <MessageThread thread={threadWith(messages)} otherName="Karim" myId={1} />
    </LanguageProvider>
  );
}

async function openReportDialog() {
  fireEvent.keyDown(screen.getByRole("button", { name: "Message options" }), { key: "Enter" });
  fireEvent.click(await screen.findByRole("menuitem", { name: "Report message" }));
  return screen.findByRole("dialog");
}

describe("FE-5.2 reporting a message from the thread", () => {
  beforeEach(() => {
    submitReport.mockReset();
  });

  it("opens the shared report dialog with the mandatory privacy note and sends the decrypted message text", async () => {
    submitReport.mockResolvedValue({ id: 71, status: "pending_ai" });
    renderThread([incoming]);

    const dialog = await openReportDialog();
    expect(within(dialog).getByText("Report message")).toBeTruthy();
    expect(within(dialog).getByText(PRIVACY_NOTE)).toBeTruthy();

    fireEvent.click(within(dialog).getByRole("radio", { name: "Harassment or abuse" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Submit report" }));

    expect(await within(dialog).findByText("Thanks, we'll review it")).toBeTruthy();
    expect(submitReport).toHaveBeenCalledTimes(1);
    expect(submitReport).toHaveBeenCalledWith({
      reportable_type: "message",
      reportable_id: 41,
      reason: "harassment_abuse",
      message_text: "Buy my fertilizer or I'll post your number everywhere",
    });

    fireEvent.click(within(dialog).getByRole("button", { name: "Done" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("sends an empty message_text for an attachment-only message and still shows the privacy note", async () => {
    submitReport.mockResolvedValue({ id: 72, status: "pending_ai" });
    renderThread([
      {
        ...incoming,
        id: 42,
        type: "attachment",
        text: "",
        files: [{ id: 9, name: "document.pdf", mime: "application/pdf", size: 2048, plainSize: 2048 }],
      },
    ]);

    const dialog = await openReportDialog();
    expect(within(dialog).getByText(PRIVACY_NOTE)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("radio", { name: "Spam" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Submit report" }));

    expect(await within(dialog).findByText("Thanks, we'll review it")).toBeTruthy();
    expect(submitReport).toHaveBeenCalledWith({
      reportable_type: "message",
      reportable_id: 42,
      reason: "spam",
      message_text: "",
    });
  });

  it("does not offer Report message for a message that can't be read on this device", async () => {
    renderThread([{ ...incoming, id: 43, text: null, unreadable: true }]);

    fireEvent.keyDown(screen.getByRole("button", { name: "Message options" }), { key: "Enter" });
    expect(await screen.findByRole("menuitem", { name: "Delete" })).toBeTruthy();
    expect(screen.queryByRole("menuitem", { name: "Report message" })).toBeNull();
  });

  it("does not offer Report message for my own message in the thread", async () => {
    renderThread([
      {
        ...incoming,
        id: 44,
        is_mine: true,
        sender_id: 1,
        text: "My own message",
      },
    ]);

    fireEvent.keyDown(screen.getByRole("button", { name: "Message options" }), { key: "Enter" });
    expect(await screen.findByRole("menuitem", { name: "Delete" })).toBeTruthy();
    expect(screen.queryByRole("menuitem", { name: "Report message" })).toBeNull();
  });
});
