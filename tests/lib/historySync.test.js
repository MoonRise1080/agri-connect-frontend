import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getConversations: vi.fn(),
  getMessageChanges: vi.fn(),
  getMessages: vi.fn(),
}));

vi.mock("@/features/messaging/api", () => ({
  getConversations: mocks.getConversations,
  getMessageChanges: mocks.getMessageChanges,
  getMessages: mocks.getMessages,
}));
vi.mock("@/features/messaging/crypto/store", () => ({
  deleteConversationRecords: vi.fn(async () => {}),
  deleteMessageRecords: vi.fn(async () => {}),
  deleteRecordsExcept: vi.fn(async () => {}),
  getMeta: vi.fn(async () => null),
  saveMessageRecords: vi.fn(async () => {}),
  setMeta: vi.fn(async () => {}),
}));
vi.mock("@/features/messaging/messageContent", () => ({
  createKeyRing: vi.fn(() => ({})),
  openMessages: vi.fn(async () => []),
  searchRecord: vi.fn(() => null),
}));

const identity = { userId: 1, version: 1, publicKey: "pk", privateKey: "sk" };

describe("FE-6.2.1 historySync backoff (FQ9-a)", () => {
  beforeEach(() => {
    mocks.getConversations.mockReset();
    mocks.getMessageChanges.mockReset();
    mocks.getMessages.mockReset();
  });

  it("stops on a 429 and skips further runs until the backoff expires", async () => {
    mocks.getConversations.mockRejectedValue({ response: { status: 429 } });
    const { syncHistory } = await import("@/features/messaging/historySync");

    await syncHistory(identity);
    expect(mocks.getConversations).toHaveBeenCalledTimes(1);

    // Still in the 60 s cooldown: nothing is requested.
    await syncHistory(identity);
    expect(mocks.getConversations).toHaveBeenCalledTimes(1);
  });
});
