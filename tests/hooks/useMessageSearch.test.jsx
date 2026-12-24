import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import useMessageSearch from "@/features/messaging/hooks/useMessageSearch";

const mocks = vi.hoisted(() => ({
  useMessagingKeys: vi.fn(),
  syncHistory: vi.fn(),
  findMessageRecords: vi.fn(),
  getMeta: vi.fn(),
}));

vi.mock("@/features/messaging/messagingKeysContext", () => ({ useMessagingKeys: mocks.useMessagingKeys }));
vi.mock("@/features/messaging/historySync", () => ({ syncHistory: mocks.syncHistory }));
vi.mock("@/features/messaging/crypto/store", () => ({
  findMessageRecords: mocks.findMessageRecords,
  getMeta: mocks.getMeta,
}));

const identity = { userId: 1, version: 1, publicKey: "pk", privateKey: "sk" };

async function flush() {
  await act(async () => {
    for (let i = 0; i < 6; i += 1) await Promise.resolve();
  });
}

describe("FE-6.2.1 useMessageSearch lazy history sync (FQ9-a)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mocks.useMessagingKeys.mockReset();
    mocks.syncHistory.mockReset();
    mocks.findMessageRecords.mockReset();
    mocks.getMeta.mockReset();
    mocks.useMessagingKeys.mockReturnValue({ identity });
    mocks.syncHistory.mockResolvedValue(undefined);
    mocks.findMessageRecords.mockResolvedValue([]);
    mocks.getMeta.mockResolvedValue({});
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("downloads nothing on mount; starts history sync on the first non-empty search, then every 5 minutes while visible", async () => {
    const { rerender } = renderHook(({ query }) => useMessageSearch(query), { initialProps: { query: "" } });
    await flush();
    expect(mocks.syncHistory).not.toHaveBeenCalled();

    rerender({ query: "hello" });
    await flush();
    expect(mocks.syncHistory).toHaveBeenCalledTimes(1);
    expect(mocks.syncHistory).toHaveBeenCalledWith(identity);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5 * 60_000);
    });
    expect(mocks.syncHistory).toHaveBeenCalledTimes(2);
  });

  it("does not start sync for a blank search and catches up on a later search after 60 s", async () => {
    const { rerender } = renderHook(({ query }) => useMessageSearch(query), { initialProps: { query: "   " } });
    await flush();
    expect(mocks.syncHistory).not.toHaveBeenCalled();

    rerender({ query: "karim" });
    await flush();
    expect(mocks.syncHistory).toHaveBeenCalledTimes(1);

    // Clearing and searching again within a minute does not download again.
    rerender({ query: "" });
    await flush();
    rerender({ query: "karim" });
    await flush();
    expect(mocks.syncHistory).toHaveBeenCalledTimes(1);

    // A search more than a minute after the last download catches up (the 5-minute refresh is not due yet).
    await act(async () => {
      await vi.advanceTimersByTimeAsync(61_000);
    });
    rerender({ query: "" });
    await flush();
    rerender({ query: "rice" });
    await flush();
    expect(mocks.syncHistory).toHaveBeenCalledTimes(2);
  });
});
