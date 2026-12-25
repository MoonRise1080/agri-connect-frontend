import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import ConversationHeader from "@/features/messaging/components/ConversationHeader";

vi.mock("@/i18n/languageContext", () => ({ useI18n: () => ({ t: (key) => key }) }));
vi.mock("@/features/messaging/components/ChatAvatar", () => ({
  default: () => <span data-testid="avatar" />,
}));

function conversation(blockedByMe) {
  const other = {
    id: 2,
    name: "Karim",
    avatar_url: null,
    online: true,
    district: "Dhaka",
  };
  if (blockedByMe !== undefined) other.blocked_by_me = blockedByMe;
  return { id: 5, pinned: false, muted: false, archived: false, other_user: other };
}

function view(props = {}) {
  return (
    <MemoryRouter>
      <ConversationHeader
        conversation={conversation(false)}
        onChange={() => {}}
        onDelete={() => {}}
        onBlock={() => {}}
        onUnblock={() => {}}
        {...props}
      />
    </MemoryRouter>
  );
}

async function openMenu() {
  fireEvent.keyDown(screen.getByRole("button", { name: "messages.chatMenu" }), { key: "Enter" });
  await screen.findAllByRole("menuitem");
}

describe("FE-5.4 ConversationHeader block / unblock menu item", () => {
  it("puts Block user in the menu directly above Delete chat, after a divider following Archive", async () => {
    render(view());
    await openMenu();

    const items = screen.getAllByRole("menuitem").map((item) => item.textContent.trim());
    expect(items).toEqual([
      "messages.pin",
      "messages.mute",
      "messages.archive",
      "messages.blockUser",
      "messages.deleteChat",
    ]);
    expect(screen.getAllByRole("separator")).toHaveLength(1);
  });

  it("treats a missing blocked_by_me flag as not blocked and opens the block confirmation through onBlock", async () => {
    const onBlock = vi.fn();
    const onUnblock = vi.fn();
    const onDelete = vi.fn();
    const onChange = vi.fn();
    render(view({ conversation: conversation(undefined), onBlock, onUnblock, onDelete, onChange }));
    await openMenu();

    fireEvent.click(screen.getByRole("menuitem", { name: "messages.blockUser" }));

    expect(onBlock).toHaveBeenCalledTimes(1);
    expect(onUnblock).not.toHaveBeenCalled();
    expect(onDelete).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("shows Unblock user instead of Block user when other_user.blocked_by_me is true, and calls onUnblock directly", async () => {
    const onBlock = vi.fn();
    const onUnblock = vi.fn();
    const onDelete = vi.fn();
    render(view({ conversation: conversation(true), onBlock, onUnblock, onDelete }));
    await openMenu();

    const items = screen.getAllByRole("menuitem").map((item) => item.textContent.trim());
    expect(items).toEqual([
      "messages.pin",
      "messages.mute",
      "messages.archive",
      "messages.unblockUser",
      "messages.deleteChat",
    ]);
    expect(screen.queryByRole("menuitem", { name: "messages.blockUser" })).toBeNull();

    fireEvent.click(screen.getByRole("menuitem", { name: "messages.unblockUser" }));

    expect(onUnblock).toHaveBeenCalledTimes(1);
    expect(onBlock).not.toHaveBeenCalled();
    expect(onDelete).not.toHaveBeenCalled();
  });
});
