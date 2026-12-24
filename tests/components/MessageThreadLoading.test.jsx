import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import MessageThread from "@/features/messaging/components/MessageThread";

vi.mock("@/i18n/languageContext", () => ({ useI18n: () => ({ t: (key) => key }) }));
vi.mock("@/features/messaging/components/DeleteMessageDialog", () => ({ default: () => null }));

const thread = {
  messages: [],
  conversation: { other_last_read_message_id: null },
  hasMoreBefore: true,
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

function view(overrides = {}) {
  return <MessageThread thread={{ ...thread, ...overrides }} otherName="Karim" myId={1} />;
}

describe("FE-6.4 message thread loading dots (decision SP7)", () => {
  it("shows a varied 3-dot loader above older messages only while they load", () => {
    const { rerender } = render(view({ loadingOlder: false }));
    expect(screen.queryByRole("status", { name: "messages.loadingOlder" })).toBeNull();

    rerender(view({ loadingOlder: true }));
    const loader = screen.getByRole("status", { name: "messages.loadingOlder" });
    expect(screen.getByRole("log").contains(loader)).toBe(true);
    expect(loader.querySelectorAll(".thread-loading-dot")).toHaveLength(3);
    expect(loader.querySelectorAll(".typing-dot")).toHaveLength(0); // not the typing bubble
    expect(loader.className).not.toContain("bg-green-600"); // dots are green, not a green bubble
    expect(loader.textContent).toBe("");

    rerender(view({ loadingOlder: false }));
    expect(screen.queryByRole("status", { name: "messages.loadingOlder" })).toBeNull();
  });

  it("shows the same 3-dot loader below newer messages while they load", () => {
    const { rerender } = render(view({ hasMoreBefore: false, hasMoreAfter: true, loadingNewer: false }));
    expect(screen.queryByRole("status", { name: "messages.loadingNewer" })).toBeNull();

    rerender(view({ hasMoreBefore: false, hasMoreAfter: true, loadingNewer: true }));
    const loader = screen.getByRole("status", { name: "messages.loadingNewer" });
    expect(loader.querySelectorAll(".thread-loading-dot")).toHaveLength(3);
    expect(loader.textContent).toBe("");

    rerender(view({ hasMoreBefore: false, hasMoreAfter: true, loadingNewer: false }));
    expect(screen.queryByRole("status", { name: "messages.loadingNewer" })).toBeNull();
  });
});
