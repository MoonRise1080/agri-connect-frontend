import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import MessageThread from "@/features/messaging/components/MessageThread";

vi.mock("@/i18n/languageContext", () => ({ useI18n: () => ({ t: (key) => key }) }));
vi.mock("@/features/messaging/components/DeleteMessageDialog", () => ({ default: () => null }));

const CLIENT_HEIGHT = 300;

function message(id, { mine = false, text = `Message ${id}` } = {}) {
  return {
    id,
    conversation_id: 1,
    sender_id: mine ? 1 : 2,
    is_mine: mine,
    type: "text",
    text,
    files: [],
    card: null,
    reply_to_message_id: null,
    edited: false,
    deleted: false,
    unreadable: false,
    status: "sent",
    created_at: new Date(Date.UTC(2027, 0, 1, 12, 0, id)).toISOString(),
  };
}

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

/** Fakes the scroll geometry of the thread's log element (jsdom has no layout). */
function fakeLayout(el, height) {
  let top = 0;
  const max = () => Math.max(0, height.value - CLIENT_HEIGHT);
  Object.defineProperty(el, "clientHeight", { configurable: true, get: () => CLIENT_HEIGHT });
  Object.defineProperty(el, "scrollHeight", { configurable: true, get: () => height.value });
  Object.defineProperty(el, "scrollTop", {
    configurable: true,
    get: () => top,
    set: (value) => {
      top = Math.min(Math.max(0, Number(value) || 0), max());
    },
  });
  return {
    top: () => top,
    scrollTo: (value) => {
      top = Math.min(Math.max(0, value), max());
    },
  };
}

function view(messages, typing = false) {
  return <MessageThread thread={threadWith(messages)} otherName="Karim" myId={1} typing={typing} />;
}

describe("MessageThread scroll position when a message arrives", () => {
  it("scrolls a received message into view even while the typing bubble is still showing", () => {
    const height = { value: 480 };
    const m1 = message(1);
    const m2 = message(2, { text: "A longer message that wraps over several lines" });
    const { rerender } = render(view([m1]));
    const log = screen.getByRole("log");
    const layout = fakeLayout(log, height);

    // The other person starts typing: the bubble appears at the end and the view follows it.
    height.value = 524;
    rerender(view([m1], true));
    expect(layout.top()).toBe(524 - CLIENT_HEIGHT);
    expect(screen.getByRole("status", { name: "messages.typing" })).toBeTruthy();

    // Their message arrives (taller than the 80 px "at bottom" margin). In the app the typing
    // flag is still true for this render and only turns false afterwards, in an effect (useTyping).
    height.value = 704;
    rerender(view([m1, m2], true));
    expect(layout.top()).toBe(704 - CLIENT_HEIGHT);

    // Next frame: typing turns off and the bubble goes away; the newest message stays in view.
    height.value = 660;
    rerender(view([m1, m2], false));
    expect(layout.top()).toBe(660 - CLIENT_HEIGHT);
  });

  it("does not move the view when the user has scrolled up and a message arrives", () => {
    const height = { value: 800 };
    const m1 = message(1);
    const { rerender } = render(view([m1]));
    const log = screen.getByRole("log");
    const layout = fakeLayout(log, height);

    layout.scrollTo(0);
    fireEvent.scroll(log); // the user scrolled up: no longer at the bottom

    height.value = 1000;
    rerender(view([m1, message(2)]));
    expect(layout.top()).toBe(0);
  });

  it("keeps the first visible message exactly where it was when older messages are prepended", () => {
    const initial = Array.from({ length: 10 }, (_, index) => message(11 + index));
    const older = [message(9), message(10)];
    const height = { value: 800 };
    const viewWith = (messages, loadingOlder) => (
      <MessageThread
        thread={{ ...threadWith(messages), hasMoreBefore: true, loadingOlder }}
        otherName="Karim"
        myId={1}
      />
    );
    const { rerender } = render(viewWith(initial, true));
    const log = screen.getByRole("log");
    const layout = fakeLayout(log, height);
    Object.defineProperty(log, "getBoundingClientRect", { configurable: true, value: () => ({ top: 0 }) });

    // Where the first shown message (11) sits inside the visible part of the thread (px from the top).
    const first = log.querySelector("#message-11");
    let top = 36;
    Object.defineProperty(first, "getBoundingClientRect", {
      configurable: true,
      value: () => ({ top: top - layout.top() }),
    });

    // The user scrolls up: the thread records where message 11 is.
    layout.scrollTo(150);
    fireEvent.scroll(log);
    expect(layout.top()).toBe(150);
    expect(first.getBoundingClientRect().top).toBe(36 - 150);

    // Two older messages arrive above (+100 px): the scroll position is adjusted by the same
    // amount, so the message stays exactly where it was instead of jumping to the earliest one.
    top = 136;
    height.value = 900;
    rerender(viewWith([...older, ...initial], false));
    expect(layout.top()).toBe(250); // 150 + 100 added above
    expect(first.getBoundingClientRect().top).toBe(36 - 150);
  });

  it("scrolls my own message into view when I send it, even while the other person is typing", () => {
    const height = { value: 800 };
    const m1 = message(1);
    const { rerender } = render(view([m1]));
    const log = screen.getByRole("log");
    const layout = fakeLayout(log, height);

    layout.scrollTo(0);
    fireEvent.scroll(log);

    // An optimistic message being sent has no id yet (see useMessages' send()).
    const sending = { ...message(2, { mine: true }), id: null, localId: "local-1", status: "sending" };
    height.value = 860;
    rerender(view([m1, sending], true));
    expect(layout.top()).toBe(860 - CLIENT_HEIGHT);
  });
});
