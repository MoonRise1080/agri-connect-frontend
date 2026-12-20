import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import MessageThread from "@/features/messaging/components/MessageThread";

vi.mock("@/i18n/languageContext", () => ({ useI18n: () => ({ t: (key) => key }) }));
vi.mock("@/features/messaging/components/DeleteMessageDialog", () => ({ default: () => null }));

const thread = {
  messages: [],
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

function view({ typing }) {
  return <MessageThread thread={thread} otherName="Karim" myId={1} typing={typing} />;
}

describe("FE-4.5 typing animation in the message thread", () => {
  it("shows nothing while the other person is not typing", () => {
    render(view({ typing: false }));
    expect(screen.queryByRole("status", { name: "messages.typing" })).toBeNull();
  });

  it("shows the animation inside the message log laid out like a normal text bubble, with the previous green/white colour scheme and no visible text", () => {
    const { rerender } = render(view({ typing: false }));
    rerender(view({ typing: true }));

    const bubble = screen.getByRole("status", { name: "messages.typing" });
    // It lives among the messages, not in the composer.
    expect(screen.getByRole("log").contains(bubble)).toBe(true);
    // Same geometry as a normal text message bubble, with the previous colour scheme:
    // green bubble and white dots.
    expect(bubble.className).toContain("bg-green-600");
    expect(bubble.className).toContain("text-white");
    expect(bubble.className).not.toContain("bg-gray-100");
    expect(bubble.className).toContain("rounded-2xl");
    expect(bubble.className).toContain("rounded-bl-md");
    expect(bubble.className).toContain("px-3");
    expect(bubble.className).toContain("py-2");
    // Three dots, animated, instead of visible text.
    expect(bubble.querySelectorAll(".typing-dot")).toHaveLength(3);
    expect(bubble.textContent).toBe("");
    expect(bubble.querySelector(".typing-dot").className).toContain("bg-white");

    // The animation is a row of the other user's side (left-aligned, max width like theirs).
    const row = bubble.closest(".px-3.py-0\\.5");
    expect(row).not.toBeNull();
    expect(row.className).not.toContain("flex-row-reverse");

    rerender(view({ typing: false }));
    expect(screen.queryByRole("status", { name: "messages.typing" })).toBeNull();
  });
});
