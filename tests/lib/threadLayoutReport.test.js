import { describe, expect, it } from "vitest";
import { canReportMessage } from "@/features/messaging/threadLayout";

const otherMessage = {
  id: 20,
  type: "text",
  sender_id: 2,
  is_mine: false,
  text: "Hello",
  files: [],
  deleted: false,
  unreadable: false,
};

describe("FE-5.2 canReportMessage", () => {
  it("allows the other person's visible text and attachment messages", () => {
    expect(canReportMessage(otherMessage, 1)).toBe(true);
    expect(
      canReportMessage(
        { ...otherMessage, type: "attachment", text: "", files: [{ id: 3, name: "doc.pdf" }] },
        1
      )
    ).toBe(true);
  });

  it("does not allow reporting the other person's message that can't be read on this device", () => {
    expect(canReportMessage({ ...otherMessage, text: null, unreadable: true }, 1)).toBe(false);
  });

  it("never allows reporting my own messages", () => {
    expect(canReportMessage({ ...otherMessage, is_mine: true, sender_id: 1 }, 1)).toBe(false);
    expect(canReportMessage({ ...otherMessage, sender_id: 1 }, 1)).toBe(false);
  });

  it("excludes system lines, messages deleted for everyone and messages that only exist locally", () => {
    expect(canReportMessage({ ...otherMessage, type: "system" }, 1)).toBe(false);
    expect(canReportMessage({ ...otherMessage, deleted: true }, 1)).toBe(false);
    expect(canReportMessage({ ...otherMessage, id: undefined, localId: "local-1" }, 1)).toBe(false);
  });
});
