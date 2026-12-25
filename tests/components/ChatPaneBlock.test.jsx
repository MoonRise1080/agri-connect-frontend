import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import LanguageProvider from "@/i18n/LanguageProvider";
import ChatPane from "@/features/messaging/components/ChatPane";

const mocks = vi.hoisted(() => ({
  useMessages: vi.fn(),
}));

vi.mock("@/features/messaging/messagingKeysContext", () => ({
  useMessagingKeys: () => ({ identity: { userId: 1 } }),
}));
vi.mock("@/features/messaging/hooks/useEcho", () => ({
  useEchoConnected: () => false,
}));
vi.mock("@/features/messaging/hooks/useMessages", () => ({
  default: (...args) => mocks.useMessages(...args),
}));
vi.mock("@/features/messaging/hooks/useTyping", () => ({
  default: () => ({ typing: false, notifyTyping: vi.fn() }),
}));
vi.mock("@/features/messaging/hooks/usePendingFiles", () => ({
  default: () => ({ items: [], add: vi.fn(), clear: vi.fn(), forSending: () => [] }),
}));
vi.mock("@/features/messaging/components/AttachmentsProvider", () => ({
  default: ({ children }) => <>{children}</>,
}));
vi.mock("@/features/messaging/components/MessageThread", () => ({
  default: () => <div data-testid="thread" />,
}));
vi.mock("@/features/messaging/components/MessageComposer", () => ({
  default: () => <div data-testid="composer" />,
}));
vi.mock("@/features/messaging/components/DeleteChatDialog", () => ({ default: () => null }));

function makeThread({ blocked = false, ...overrides } = {}) {
  return {
    status: "ready",
    conversation: {
      id: 7,
      pinned: false,
      muted: false,
      archived: false,
      last_read_message_id: 10,
      other_user: {
        id: 2,
        name: "Karim",
        avatar_url: null,
        online: true,
        district: "Dhaka",
        blocked_by_me: blocked,
      },
    },
    messages: [],
    setState: vi.fn(async () => ({})),
    deleteChat: vi.fn(async () => {}),
    block: vi.fn(async () => true),
    unblock: vi.fn(async () => false),
    reload: vi.fn(),
    ...overrides,
  };
}

function renderPane(thread, onListChanged = vi.fn()) {
  mocks.useMessages.mockReturnValue(thread);
  render(
    <LanguageProvider>
      <MemoryRouter>
        <ChatPane conversationId={7} fallback={null} onListChanged={onListChanged} />
      </MemoryRouter>
    </LanguageProvider>
  );
  onListChanged.mockClear(); // the pane refreshes the list once after opening
  return onListChanged;
}

async function openChatMenu() {
  fireEvent.keyDown(screen.getByRole("button", { name: "Chat options" }), { key: "Enter" });
  return screen.findByRole("menuitem", { name: "Block user" });
}

describe("FE-5.4 blocking in an open chat (ChatPane)", () => {
  beforeEach(() => {
    mocks.useMessages.mockReset();
  });

  it("keeps the composer and shows no banner while I haven't blocked the user", () => {
    renderPane(makeThread({ blocked: false }));

    expect(screen.getByTestId("thread")).toBeTruthy();
    expect(screen.getByTestId("composer")).toBeTruthy();
    expect(screen.queryByText("You blocked this user")).toBeNull();
    expect(screen.queryByRole("button", { name: "Unblock" })).toBeNull();
  });

  it("shows the blocked banner instead of the composer and keeps the history readable when I blocked the user", () => {
    const thread = makeThread({ blocked: true });
    renderPane(thread);

    expect(screen.getByTestId("thread")).toBeTruthy();
    expect(screen.getByText("You blocked this user")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Unblock" })).toBeTruthy();
    expect(screen.queryByTestId("composer")).toBeNull();
  });

  it("asks for confirmation before blocking, and blocks only after Block user is pressed", async () => {
    const thread = makeThread();
    const onListChanged = renderPane(thread);

    fireEvent.click(await openChatMenu());
    let dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText("Block Karim?")).toBeTruthy();
    expect(
      within(dialog).getByText(
        "You won't be able to message each other. Your chat history stays readable, and you can unblock them at any time."
      )
    ).toBeTruthy();

    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(thread.block).not.toHaveBeenCalled();

    fireEvent.click(await openChatMenu());
    dialog = await screen.findByRole("alertdialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Block user" }));

    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(thread.block).toHaveBeenCalledTimes(1);
    expect(onListChanged).toHaveBeenCalledTimes(1);
    expect(thread.setState).not.toHaveBeenCalled();
    expect(thread.deleteChat).not.toHaveBeenCalled();
  });

  it("keeps the confirmation open with the error when blocking fails", async () => {
    const thread = makeThread();
    thread.block.mockRejectedValueOnce({ response: { data: { error: "Couldn't block this user." } } });
    const onListChanged = renderPane(thread);

    fireEvent.click(await openChatMenu());
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Block user" }));

    expect(await within(dialog).findByRole("alert")).toHaveProperty("textContent", "Couldn't block this user.");
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    expect(onListChanged).not.toHaveBeenCalled();
  });

  it("unblocks from the banner button and refreshes the chat list", async () => {
    const thread = makeThread({ blocked: true });
    const onListChanged = renderPane(thread);

    fireEvent.click(screen.getByRole("button", { name: "Unblock" }));

    await waitFor(() => expect(thread.unblock).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(onListChanged).toHaveBeenCalledTimes(1));
    expect(thread.block).not.toHaveBeenCalled();
  });

  it("offers Unblock user in the chat menu and unblocks at once without a confirmation", async () => {
    const thread = makeThread({ blocked: true });
    const onListChanged = renderPane(thread);

    fireEvent.keyDown(screen.getByRole("button", { name: "Chat options" }), { key: "Enter" });
    const item = await screen.findByRole("menuitem", { name: "Unblock user" });
    expect(screen.queryByRole("menuitem", { name: "Block user" })).toBeNull();
    fireEvent.click(item);

    await waitFor(() => expect(thread.unblock).toHaveBeenCalledTimes(1));
    expect(thread.block).not.toHaveBeenCalled();
    expect(screen.queryByRole("alertdialog")).toBeNull();
    await waitFor(() => expect(onListChanged).toHaveBeenCalledTimes(1));
  });

  it("shows a notice when unblocking fails and keeps the banner", async () => {
    const thread = makeThread({ blocked: true });
    thread.unblock.mockRejectedValueOnce({ response: { data: { error: "Couldn't unblock this user." } } });
    renderPane(thread);

    fireEvent.click(screen.getByRole("button", { name: "Unblock" }));

    expect(await screen.findByRole("alert")).toHaveProperty("textContent", "Couldn't unblock this user.");
    expect(screen.getByText("You blocked this user")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Unblock" }).disabled).toBe(false);
  });
});
