import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import ConversationHeader from "@/features/messaging/components/ConversationHeader";

vi.mock("@/i18n/languageContext", () => ({ useI18n: () => ({ t: (key) => key }) }));
vi.mock("@/features/messaging/components/ChatAvatar", () => ({
  default: () => <span data-testid="avatar" />,
}));

const conversation = {
  id: 5,
  pinned: false,
  muted: false,
  archived: false,
  other_user: {
    id: 2,
    name: "Karim",
    avatar_url: null,
    online: true,
    district: "Dhaka",
  },
};

function view(props = {}) {
  return (
    <MemoryRouter>
      <ConversationHeader
        conversation={conversation}
        onChange={() => {}}
        onDelete={() => {}}
        {...props}
      />
    </MemoryRouter>
  );
}

describe("FE-4.5 ConversationHeader typing indicator", () => {
  it("shows online normally, and the typing text right below the name instead of online while the other person is typing", () => {
    const { rerender } = render(view({ typing: false }));
    expect(screen.getByText("messages.online")).toBeTruthy();
    expect(screen.queryByText("messages.typing")).toBeNull();

    rerender(view({ typing: true }));
    expect(screen.getByText("messages.typing")).toBeTruthy();
    // The animation bubble lives above the message box (MessageComposer), not in the header.
    expect(screen.queryByRole("status", { name: "messages.typing" })).toBeNull();
    expect(screen.queryByText("messages.online")).toBeNull();
  });

  it("shows the district when the other person is offline and not typing, but the typing text wins when they type", () => {
    const offline = {
      ...conversation,
      other_user: { ...conversation.other_user, online: false },
    };
    const { rerender } = render(view({ conversation: offline }));
    expect(screen.getByText("Dhaka")).toBeTruthy();

    rerender(view({ conversation: offline, typing: true }));
    expect(screen.getByText("messages.typing")).toBeTruthy();
    expect(screen.queryByText("Dhaka")).toBeNull();
  });
});
