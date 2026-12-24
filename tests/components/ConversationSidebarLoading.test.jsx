import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ConversationSidebar from "@/features/messaging/components/ConversationSidebar";

vi.mock("@/i18n/languageContext", () => ({ useI18n: () => ({ t: (key) => key }) }));
vi.mock("@/features/messaging/components/ConversationListItem", () => ({
  default: ({ conversation }) => <li>{conversation.id}</li>,
}));
vi.mock("@/features/messaging/components/SearchResults", () => ({ default: () => null }));

function list(overrides = {}) {
  return {
    conversations: [{ id: 5 }],
    status: "ready",
    error: null,
    hasMore: true,
    loadingMore: false,
    loadMore: vi.fn(),
    refresh: vi.fn(),
    ...overrides,
  };
}

function view(overrides = {}) {
  return (
    <ConversationSidebar
      list={list(overrides)}
      query=""
      onQueryChange={vi.fn()}
      filter="all"
      onFilterChange={vi.fn()}
      messageSearch={{ results: [], searching: false, syncing: false }}
      activeId={null}
    />
  );
}

describe("FE-6.4 conversation list loading spinner (decision SP7)", () => {
  it("shows a circular loading animation while loading more, with the Show more button as fallback", () => {
    const observe = vi.fn();
    const disconnect = vi.fn();
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        observe = observe;
        disconnect = disconnect;
      },
    );

    const { rerender } = render(view({ loadingMore: true }));
    const loader = screen.getByRole("status", { name: "messages.loading" });
    expect(loader.querySelector(".animate-spin")).not.toBeNull();
    expect(loader.textContent).toBe("");
    expect(screen.queryByRole("button", { name: "messages.loadMore" })).toBeNull();

    rerender(view({ loadingMore: false }));
    expect(screen.queryByRole("status", { name: "messages.loading" })).toBeNull();
    expect(screen.getByRole("button", { name: "messages.loadMore" })).toBeTruthy();
    vi.unstubAllGlobals();
  });
});
