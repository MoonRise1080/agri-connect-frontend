import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import MessageComposer from "@/features/messaging/components/MessageComposer";

const mocks = vi.hoisted(() => ({
  setText: vi.fn(),
}));

vi.mock("@/i18n/languageContext", () => ({ useI18n: () => ({ t: (key) => key }) }));
vi.mock("@/features/messaging/hooks/useDraft", () => ({
  default: () => ({ text: "", setText: mocks.setText, clear: vi.fn(), ready: true }),
}));
vi.mock("@/features/messaging/hooks/useTouchScreen", () => ({ default: () => false }));
vi.mock("@/features/messaging/components/AttachmentMenu", () => ({ default: () => null }));
vi.mock("@/features/messaging/components/AttachmentPreview", () => ({ default: () => null }));
vi.mock("@/features/messaging/components/EmojiPicker", () => ({ default: () => null }));
vi.mock("@/features/messaging/components/ReplyQuote", () => ({ default: () => null }));

function element({ onTyping = vi.fn() } = {}) {
  return (
    <MessageComposer
      thread={{ send: vi.fn(), edit: vi.fn() }}
      conversationId={7}
      otherName="Karim"
      pending={{ items: [], add: vi.fn(), clear: vi.fn(), forSending: vi.fn(() => []) }}
      replyTo={null}
      onCancelReply={vi.fn()}
      editing={null}
      onEditingChange={vi.fn()}
      onTyping={onTyping}
    />
  );
}

describe("FE-4.5 MessageComposer typing notification", () => {
  it("calls onTyping while the user types real text, not when the box is cleared", () => {
    const onTyping = vi.fn();
    render(element({ onTyping }));
    const box = screen.getByRole("textbox");

    fireEvent.change(box, { target: { value: "Hello" } });
    expect(mocks.setText).toHaveBeenCalledWith("Hello");
    expect(onTyping).toHaveBeenCalledTimes(1);

    fireEvent.change(box, { target: { value: "" } });
    expect(onTyping).toHaveBeenCalledTimes(1);

    fireEvent.change(box, { target: { value: "   " } });
    expect(onTyping).toHaveBeenCalledTimes(1);
  });

  it("keeps the typing animation out of the composer: it belongs in the message thread", () => {
    render(element());
    expect(screen.queryByRole("status", { name: "messages.typing" })).toBeNull();
  });
});
