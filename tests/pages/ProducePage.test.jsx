import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import LanguageProvider from "@/i18n/LanguageProvider";
import ProducePage from "@/features/produce/pages/ProducePage";
import { LISTING_PAGE_SIZE } from "@/constants/listing";

// Light FE-7.5 page test: the feed hook and leaf components are mocked so we can cover the
// market bar, chips, view toggle and the grid without a browser.
const mocks = vi.hoisted(() => ({
  useListingFeed: vi.fn(),
  getProduces: vi.fn(),
  setCategory: vi.fn(),
  setSearch: vi.fn(),
  reload: vi.fn(),
  replaceItem: vi.fn(),
  removeItem: vi.fn(),
  offerChatSetup: vi.fn(),
}));

vi.mock("@/hooks/useListingFeed", () => ({ default: mocks.useListingFeed }));
vi.mock("@/features/produce/api", () => ({ getProduces: mocks.getProduces }));
vi.mock("@/components/layout/Navbar", () => ({ default: () => null }));
vi.mock("@/features/profile/components/ProfileCompletionBanner", () => ({ default: () => null }));
vi.mock("@/features/messaging/components/ChatPromptBanner", () => ({ default: () => null }));
vi.mock("@/features/messaging/messagingKeysContext", () => ({
  useMessagingKeys: () => ({ offerChatSetup: mocks.offerChatSetup }),
}));
vi.mock("@/features/produce/components/ListProduceDialog", () => ({
  default: () => <button type="button">List Your Produce</button>,
  ListProduceDialog: () => null,
}));
vi.mock("@/features/produce/components/ProduceCard", () => ({
  default: ({ produce, layout = "grid" }) => (
    <article data-testid="produce-card" data-layout={layout}>
      {produce.title}
    </article>
  ),
}));
vi.mock("@/features/produce/components/ProduceCardSkeleton", () => ({
  default: ({ layout = "grid" }) => <div data-testid="produce-skeleton" data-layout={layout} />,
}));

const listings = [{ id: 1, title: "Fresh Tomatoes" }, { id: 2, title: "Mint Leaves" }];

function feed(overrides = {}) {
  return {
    items: listings,
    loading: false,
    loadingMore: false,
    hasMore: false,
    error: null,
    filters: { category: "all", search: "" },
    setCategory: mocks.setCategory,
    setSearch: mocks.setSearch,
    reload: mocks.reload,
    replaceItem: mocks.replaceItem,
    removeItem: mocks.removeItem,
    ...overrides,
  };
}

function renderPage() {
  return render(
    <LanguageProvider>
      <ProducePage />
    </LanguageProvider>
  );
}

beforeEach(() => {
  mocks.useListingFeed.mockReturnValue(feed());
});

describe("FE-7.5 ProducePage shell", () => {
  it("renders the canvas shell, display header, market bar, chips and grid without StatusDropdown", () => {
    const { container } = renderPage();
    const root = container.firstElementChild;
    expect(root.className).toContain("relative");
    expect(root.className).toContain("isolate");
    expect(root.className).toContain("min-h-screen");
    expect(root.className).toContain("bg-canvas");
    expect(root.querySelector(".font-prose")).toBeTruthy();
    // The decorative repeating produce pattern sits behind the page content.
    const pattern = root.querySelector('svg[aria-hidden="true"] pattern#produce-market-pattern');
    expect(pattern).toBeTruthy();
    expect(root.querySelector('svg[aria-hidden="true"]').getAttribute("class")).toContain("-z-10");

    const header = screen.getByRole("banner");
    expect(header.className).toBe("mx-auto max-w-7xl px-4 pb-6 pt-10 sm:px-6 lg:px-8 lg:pb-7 lg:pt-12");
    const heading = screen.getByRole("heading", { level: 1, name: "Fresh Produce Market" });
    expect(heading.className).toContain("font-display");
    expect(heading.className).toContain("text-4xl");
    expect(heading.className).toContain("sm:text-5xl");
    expect(heading.className).toContain("tracking-[-0.02em]");
    expect(screen.getByText("Connect directly with farmers for the freshest produce").className).toContain("max-w-md");
    // Title + subtitle sit on a canvas-coloured mask so the background pattern never runs under the text.
    const titleMask = heading.parentElement;
    expect(titleMask.className).toContain("bg-canvas");
    expect(titleMask.className).toContain("w-fit");
    expect(screen.getByRole("button", { name: "List Your Produce" })).toBeTruthy();
    // The old StatusDropdown is gone from this page only.
    expect(screen.queryByText("Status")).toBeNull();

    const input = screen.getByRole("textbox", { name: "Search produce" });
    expect(input.getAttribute("placeholder")).toBe("Search produce…");
    expect(screen.getByRole("button", { name: "Search" }).getAttribute("type")).toBe("submit");

    const bar = input.closest(".shadow-card");
    expect(bar.className).toContain("rounded-2xl");
    expect(bar.className).toContain("border-gray-300");
    expect(bar.className).toContain("bg-surface");
    expect(bar.className).toContain("sm:flex-row");

    expect(screen.getByRole("group", { name: "Filter by category" })).toBeTruthy();
    expect(screen.getByRole("group", { name: "View" })).toBeTruthy();

    const cards = screen.getAllByTestId("produce-card");
    expect(cards).toHaveLength(2);
    const grid = cards[0].parentElement;
    expect(cards[1].parentElement).toBe(grid);
    expect(grid.className).toContain("grid gap-6");
    expect(grid.className).toContain("grid-cols-1");
    expect(grid.className).toContain("md:grid-cols-2");
    expect(grid.className).toContain("lg:grid-cols-3");
    expect(cards[0].dataset.layout).toBe("grid");
    expect(mocks.useListingFeed).toHaveBeenCalledWith(mocks.getProduces, LISTING_PAGE_SIZE.grid);
  });

  it("keeps cards unwrapped (no per-card motion wrapper) and uses the grid skeleton count", () => {
    mocks.useListingFeed.mockReturnValue(feed({ items: [], loading: true, hasMore: true }));
    const { container } = renderPage();

    expect(screen.queryAllByTestId("produce-card")).toHaveLength(0);
    expect(screen.getAllByTestId("produce-skeleton")).toHaveLength(LISTING_PAGE_SIZE.grid);
    for (const skeleton of screen.getAllByTestId("produce-skeleton")) {
      expect(skeleton.parentElement.className).toContain("grid gap-6");
      expect(skeleton.parentElement.className).toContain("md:grid-cols-2");
      expect(skeleton.dataset.layout).toBe("grid");
    }
    expect(container.querySelectorAll(".font-prose article")).toHaveLength(0);
  });

  it("search submit sends the typed query to setSearch", () => {
    renderPage();
    const input = screen.getByRole("textbox", { name: "Search produce" });
    fireEvent.change(input, { target: { value: "tomato" } });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));

    expect(mocks.setSearch).toHaveBeenCalledTimes(1);
    expect(mocks.setSearch).toHaveBeenCalledWith("tomato");
  });

  it("chip click calls setCategory; the active All chip sends nothing", () => {
    renderPage();
    const group = screen.getByRole("group", { name: "Filter by category" });

    fireEvent.click(within(group).getByRole("button", { name: "Fruits" }));
    expect(mocks.setCategory).toHaveBeenCalledTimes(1);
    expect(mocks.setCategory).toHaveBeenCalledWith("fruits");

    fireEvent.click(within(group).getByRole("button", { name: "All" }));
    expect(mocks.setCategory).toHaveBeenCalledTimes(1);
  });

  it("view toggle switches grid <-> list, moves the thumb and changes the page size", async () => {
    renderPage();
    const viewGroup = screen.getByRole("group", { name: "View" });
    const gridButton = within(viewGroup).getByRole("button", { name: "Grid view" });
    const listButton = within(viewGroup).getByRole("button", { name: "List view" });

    expect(gridButton.getAttribute("aria-pressed")).toBe("true");
    expect(listButton.getAttribute("aria-pressed")).toBe("false");
    const thumb = gridButton.querySelector(".pointer-events-none");
    expect(thumb).toBeTruthy();
    expect(thumb.className).toContain("absolute");
    expect(thumb.className).toContain("inset-0");
    expect(thumb.className).toContain("rounded-lg");
    expect(thumb.className).toContain("bg-green-600");
    expect(listButton.querySelector(".pointer-events-none")).toBeNull();

    fireEvent.click(listButton);

    expect(listButton.getAttribute("aria-pressed")).toBe("true");
    expect(gridButton.getAttribute("aria-pressed")).toBe("false");
    expect(listButton.querySelector(".pointer-events-none")).toBeTruthy();
    expect(gridButton.querySelector(".pointer-events-none")).toBeNull();

    // The view change runs through AnimatePresence (mode="wait"): the old grid fades out
    // first, then the new view mounts with the list layout.
    await waitFor(() => {
      const cards = screen.getAllByTestId("produce-card");
      expect(cards.every((card) => card.dataset.layout === "list")).toBe(true);
    });
    const grid = screen.getAllByTestId("produce-card")[0].parentElement;
    expect(grid.className).toContain("grid-cols-1");
    expect(grid.className).not.toContain("md:grid-cols-2");
    expect(screen.getAllByTestId("produce-card").every((card) => card.dataset.layout === "list")).toBe(true);
    expect(mocks.useListingFeed).toHaveBeenLastCalledWith(mocks.getProduces, LISTING_PAGE_SIZE.list);

    fireEvent.click(gridButton);
    expect(gridButton.getAttribute("aria-pressed")).toBe("true");
    await waitFor(() => {
      expect(screen.getAllByTestId("produce-card")[0].dataset.layout).toBe("grid");
    });
    expect(mocks.useListingFeed).toHaveBeenLastCalledWith(mocks.getProduces, LISTING_PAGE_SIZE.grid);
  });

  it("in list mode the loading skeletons use the list page size and layout", async () => {
    mocks.useListingFeed.mockReturnValue(feed({ items: [], loading: true, hasMore: true }));
    renderPage();
    expect(screen.getAllByTestId("produce-skeleton")).toHaveLength(LISTING_PAGE_SIZE.grid);
    fireEvent.click(screen.getByRole("button", { name: "List view" }));
    await waitFor(() => {
      const skeletons = screen.getAllByTestId("produce-skeleton");
      expect(skeletons).toHaveLength(LISTING_PAGE_SIZE.list);
      expect(skeletons.every((skeleton) => skeleton.dataset.layout === "list")).toBe(true);
    });
  });

  it("keeps the loading-more, no-more and empty texts on the canvas, masked from the background pattern", () => {
    mocks.useListingFeed.mockReturnValue(feed({ loadingMore: true, hasMore: true }));
    const first = renderPage();
    const loadingMore = screen.getByText("Loading more produces...");
    expect(loadingMore.className).toContain("bg-canvas");
    expect(loadingMore.className).toContain("w-fit");
    expect(loadingMore.className).toContain("text-gray-600");
    first.unmount();

    mocks.useListingFeed.mockReturnValue(feed({ hasMore: false }));
    const second = renderPage();
    const noMore = screen.getByText("No more produces to load");
    expect(noMore.className).toContain("bg-canvas");
    expect(noMore.className).toContain("w-fit");
    expect(noMore.className).toContain("text-gray-600");
    second.unmount();

    mocks.useListingFeed.mockReturnValue(feed({ items: [] }));
    renderPage();
    const empty = screen.getByText("No produces found matching your criteria");
    expect(empty.className).toContain("bg-canvas");
    expect(empty.className).toContain("w-fit");
    expect(empty.className).toContain("text-lg");
  });
});
