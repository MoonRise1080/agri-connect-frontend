import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import LanguageProvider from "@/i18n/LanguageProvider";
import MessageBubble from "@/features/messaging/components/MessageBubble";

const failedMessage = {
  localId: "local-1",
  id: null,
  conversation_id: 7,
  type: "text",
  sender_id: 1,
  is_mine: true,
  text: "Hello there",
  files: [],
  card: null,
  reply_to_message_id: null,
  deleted: false,
  unreadable: false,
  edited: false,
  created_at: "2026-12-25T10:00:00.000Z",
  status: "failed",
  progress: 0,
  failure: "USER_UNAVAILABLE",
};

function view(message, props = {}) {
  return (
    <LanguageProvider>
      <MessageBubble message={message} otherName="Karim" myId={1} onDelete={vi.fn()} {...props} />
    </LanguageProvider>
  );
}

describe("FE-5.4 sending when the other person has blocked me", () => {
  it("shows the generic unavailable error in the failed bubble, keeps Retry / Remove and never mentions blocking", () => {
    const onRetry = vi.fn();
    const onDiscard = vi.fn();
    render(view(failedMessage, { onRetry, onDiscard }));

    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("You can't message this user right now.");
    expect(alert.textContent).not.toContain("Not sent");
    expect(alert.textContent).not.toMatch(/block/i);
    expect(screen.getByText("Hello there")).toBeTruthy();

    fireEvent.click(within(alert).getByRole("button", { name: "Retry" }));
    fireEvent.click(within(alert).getByRole("button", { name: "Remove" }));
    expect(onRetry).toHaveBeenCalledWith("local-1");
    expect(onDiscard).toHaveBeenCalledWith("local-1");
  });

  it("keeps the usual Not sent. text for other send failures", () => {
    render(view({ ...failedMessage, localId: "local-2", failure: "NETWORK" }));

    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("Not sent.");
    expect(alert.textContent).not.toContain("You can't message this user right now.");
  });
});
