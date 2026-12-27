import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createMemoryRouter,
  MemoryRouter,
  Route,
  RouterProvider,
  Routes,
  useLocation,
} from "react-router-dom";
import LanguageProvider from "@/i18n/LanguageProvider";
import { formatShortDate, formatTime } from "@/lib/format";
import AdminContactRevealsPage from "@/features/admin/pages/AdminContactRevealsPage";

const mocks = vi.hoisted(() => ({
  useAdminContactReveals: vi.fn(),
  useAdminContactRevealSummary: vi.fn(),
}));

vi.mock("@/features/admin/hooks/useAdminContactReveals", () => ({
  default: mocks.useAdminContactReveals,
}));
vi.mock("@/features/admin/hooks/useAdminContactRevealSummary", () => ({
  default: mocks.useAdminContactRevealSummary,
}));

// Backend UserPublicResource (used for viewers, sellers and top lists).
const person = (overrides) => ({
  id: 7,
  name: "Karim Ahmed",
  avatar_url: null,
  district: "Tangail",
  member_since: "2026-01-15",
  ...overrides,
});

// Backend AdminContactRevealResource row (BE-9.5.2).
const reveal = (overrides) => ({
  id: 1,
  viewer: person({ id: 7, name: "Karim Ahmed", district: "Tangail" }),
  seller: person({
    id: 9,
    name: "Nusrat Jahan",
    avatar_url: "https://example.test/nusrat.jpg",
    district: "Dhaka",
  }),
  listing_type: "produce",
  listing_id: 12,
  created_at: "2026-12-26T10:00:00+00:00",
  ...overrides,
});

const ROWS = [
  reveal(),
  reveal({
    id: 2,
    viewer: null,
    seller: person({ id: 11, name: "Rashed Mia", district: null }),
    listing_type: "equipment",
    listing_id: 204,
    created_at: "2026-12-25T08:30:00+00:00",
  }),
];

// Backend GET /api/admin/contact-reveals/summary?days=30 payload (BE-9.5.2).
const SUMMARY = {
  days: 30,
  total: 18,
  top_viewers: [
    { user: person({ id: 7, name: "Karim Ahmed", district: "Tangail" }), count: 5 },
    {
      user: person({
        id: 4,
        name: "Nusrat Jahan",
        avatar_url: "https://example.test/nusrat.jpg",
        district: "Dhaka",
      }),
      count: 1,
    },
  ],
  top_sellers: [{ user: person({ id: 9, name: "Rashed Mia", district: "Sylhet" }), count: 3 }],
};

const PAGINATION = { current_page: 1, per_page: 20, total: 43, last_page: 3 };

const listSuccess = (data = ROWS, pagination = PAGINATION) => ({
  status: "success",
  data,
  pagination,
  error: null,
  retry: vi.fn(),
});
const summarySuccess = (data = SUMMARY) => ({
  status: "success",
  data,
  error: null,
  retry: vi.fn(),
});
const listLoading = () => ({
  status: "loading",
  data: null,
  pagination: null,
  error: null,
  retry: vi.fn(),
});
const summaryLoading = () => ({ status: "loading", data: null, error: null, retry: vi.fn() });

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{`${location.pathname}${location.search}`}</div>;
}

function renderPage(entry = "/admin/contact-reveals") {
  return render(
    <LanguageProvider>
      <MemoryRouter initialEntries={[entry]}>
        <LocationProbe />
        <Routes>
          <Route path="/admin/contact-reveals" element={<AdminContactRevealsPage />} />
        </Routes>
      </MemoryRouter>
    </LanguageProvider>
  );
}

function renderRouter(initialEntries, initialIndex = 0) {
  const router = createMemoryRouter(
    [{ path: "/admin/contact-reveals", element: <AdminContactRevealsPage /> }],
    { initialEntries, initialIndex }
  );
  render(
    <LanguageProvider>
      <RouterProvider router={router} />
    </LanguageProvider>
  );
  return router;
}

const currentLocation = () => screen.getByTestId("location").textContent;
const lastQuery = () => mocks.useAdminContactReveals.mock.calls.at(-1)[0];
const summaryPanel = () =>
  screen.getByRole("heading", { level: 2, name: "Last 30 days" }).closest("section");
const listPanel = () =>
  screen.getByRole("heading", { level: 2, name: "Reveal log" }).closest("section");
const rowItems = () => within(listPanel()).getAllByRole("listitem");
const viewerInput = () => screen.getByLabelText("Viewer ID");
const sellerInput = () => screen.getByLabelText("Seller ID");
const typeSelect = () => screen.getByLabelText("Listing type");
const fromInput = () => screen.getByLabelText("From");
const toInput = () => screen.getByLabelText("To");
const applyButton = () => screen.getByRole("button", { name: "Apply filters" });

// FE-9.7.2 / UI21: /admin/contact-reveals shows the 30-day summary (total + top viewers and
// sellers) and the paginated reveal log with viewer/seller/type/date filters in the URL.
describe("FE-9.7 AdminContactRevealsPage", () => {
  beforeEach(() => {
    mocks.useAdminContactReveals.mockReset();
    mocks.useAdminContactRevealSummary.mockReset();
    mocks.useAdminContactRevealSummary.mockReturnValue(summarySuccess());
  });

  it("shows the heading, log note, summary panel, filter controls and loading skeletons", () => {
    mocks.useAdminContactReveals.mockReturnValue(listLoading());
    mocks.useAdminContactRevealSummary.mockReturnValue(summaryLoading());
    renderPage();

    const heading = screen.getByRole("heading", { level: 1, name: "Contact reveals" });
    expect(heading.className).toContain("font-display");
    expect(
      screen.getByText(
        "See who revealed a seller's phone number, when it happened and on which listing."
      )
    ).toBeTruthy();
    expect(screen.getByText(/Only reveals from now on are logged/)).toBeTruthy();

    // Summary panel: title, meta and its own loading skeleton.
    expect(summaryPanel()).toBeTruthy();
    expect(
      within(summaryPanel()).getByText("Top viewers and sellers by phone reveals in the last 30 days.")
    ).toBeTruthy();
    const summaryStatus = within(summaryPanel()).getByRole("status");
    expect(summaryStatus.getAttribute("aria-busy")).toBe("true");
    expect(summaryStatus.textContent).toContain("Loading the summary…");
    expect(summaryStatus.querySelector(".animate-pulse")).toBeTruthy();

    // Filter controls.
    expect(viewerInput().getAttribute("type")).toBe("number");
    expect(viewerInput().getAttribute("min")).toBe("1");
    expect(viewerInput().value).toBe("");
    expect(viewerInput().getAttribute("placeholder")).toBe("Any viewer");
    expect(sellerInput().getAttribute("type")).toBe("number");
    expect(sellerInput().getAttribute("min")).toBe("1");
    expect(sellerInput().value).toBe("");
    expect(sellerInput().getAttribute("placeholder")).toBe("Any seller");
    expect(Array.from(typeSelect().options).map((option) => [option.value, option.textContent])).toEqual([
      ["", "All listing types"],
      ["produce", "Produce listing"],
      ["equipment", "Equipment listing"],
    ]);
    expect(fromInput().getAttribute("type")).toBe("date");
    expect(fromInput().value).toBe("");
    expect(toInput().getAttribute("type")).toBe("date");
    expect(toInput().value).toBe("");
    expect(applyButton().getAttribute("type")).toBe("submit");
    expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();

    // List panel skeleton.
    const listStatus = within(listPanel()).getByRole("status");
    expect(listStatus.getAttribute("aria-busy")).toBe("true");
    expect(listStatus.textContent).toContain("Loading contact reveals…");
    expect(listStatus.querySelector(".animate-pulse")).toBeTruthy();
    expect(within(listPanel()).queryByRole("list")).toBeNull();

    expect(mocks.useAdminContactReveals).toHaveBeenCalledWith({
      viewerId: "",
      sellerId: "",
      type: "",
      from: "",
      to: "",
      page: 1,
    });
    // The summary always covers the last ADMIN_STATS_DAYS (30) days, independent of the filters.
    expect(mocks.useAdminContactRevealSummary).toHaveBeenCalledWith(30);
  });

  it("reads viewer, seller, type, dates and page from the URL and ignores invalid values", () => {
    mocks.useAdminContactReveals.mockReturnValue(listSuccess());
    const first = renderPage(
      "/admin/contact-reveals?viewer_id=7&seller_id=9&type=produce&from=2026-12-01&to=2026-12-26&page=2"
    );

    expect(lastQuery()).toEqual({
      viewerId: "7",
      sellerId: "9",
      type: "produce",
      from: "2026-12-01",
      to: "2026-12-26",
      page: 2,
    });
    expect(viewerInput().value).toBe("7");
    expect(sellerInput().value).toBe("9");
    expect(typeSelect().value).toBe("produce");
    expect(fromInput().value).toBe("2026-12-01");
    expect(toInput().value).toBe("2026-12-26");
    expect(screen.getByRole("button", { name: "Clear filters" })).toBeTruthy();
    expect(mocks.useAdminContactRevealSummary).toHaveBeenCalledWith(30);
    first.unmount();

    mocks.useAdminContactRevealSummary.mockClear();
    renderPage(
      "/admin/contact-reveals?viewer_id=abc&seller_id=0&type=blog&from=not-a-date&to=2026-02-30&page=0"
    );
    expect(lastQuery()).toEqual({
      viewerId: "",
      sellerId: "",
      type: "",
      from: "",
      to: "",
      page: 1,
    });
    expect(viewerInput().value).toBe("");
    expect(sellerInput().value).toBe("");
    expect(typeSelect().value).toBe("");
    expect(fromInput().value).toBe("");
    expect(toInput().value).toBe("");
    expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
    expect(screen.getByText("43 reveals, newest first")).toBeTruthy();
    expect(mocks.useAdminContactRevealSummary).toHaveBeenCalledWith(30);
  });

  it("renders the 30-day summary with the total and top viewers/sellers linking to user details", () => {
    mocks.useAdminContactReveals.mockReturnValue(listSuccess());
    mocks.useAdminContactRevealSummary.mockReturnValue(
      summarySuccess({ ...SUMMARY, total: 1234 })
    );
    renderPage();

    const panel = within(summaryPanel());
    expect(panel.getByText("Total reveals")).toBeTruthy();
    expect(panel.getByText("1,234")).toBeTruthy();
    expect(panel.getByText("In the last 30 days")).toBeTruthy();
    expect(panel.getByRole("heading", { level: 3, name: "Top viewers" })).toBeTruthy();
    expect(panel.getByRole("heading", { level: 3, name: "Top sellers" })).toBeTruthy();

    const karim = panel.getByRole("link", { name: /Karim Ahmed/ });
    expect(karim.getAttribute("href")).toBe("/admin/users/7");
    expect(karim.querySelector("img").getAttribute("src")).toBe("/images/user-avatar.png");
    expect(within(karim).getByText("Karim Ahmed")).toBeTruthy();
    expect(within(karim).getByText("#7 · Tangail")).toBeTruthy();
    expect(within(karim).getByText("5 reveals")).toBeTruthy();

    const nusrat = panel.getByRole("link", { name: /Nusrat Jahan/ });
    expect(nusrat.getAttribute("href")).toBe("/admin/users/4");
    expect(nusrat.querySelector("img").getAttribute("src")).toBe(
      "https://example.test/nusrat.jpg"
    );
    expect(within(nusrat).getByText("Nusrat Jahan")).toBeTruthy();
    expect(within(nusrat).getByText("#4 · Dhaka")).toBeTruthy();
    expect(within(nusrat).getByText("1 reveal")).toBeTruthy();

    const rashed = panel.getByRole("link", { name: /Rashed Mia/ });
    expect(rashed.getAttribute("href")).toBe("/admin/users/9");
    expect(within(rashed).getByText("#9 · Sylhet")).toBeTruthy();
    expect(within(rashed).getByText("3 reveals")).toBeTruthy();
    expect(panel.getByText("5 reveals")).toBeTruthy();
  });

  it("shows the summary empty state, its own error with retry, and keeps the list working", () => {
    mocks.useAdminContactReveals.mockReturnValue(listSuccess());
    mocks.useAdminContactRevealSummary.mockReturnValue(
      summarySuccess({ days: 30, total: 0, top_viewers: [], top_sellers: [] })
    );
    const empty = renderPage();

    const panel = within(summaryPanel());
    expect(panel.getByText("Total reveals")).toBeTruthy();
    expect(panel.getByText("0")).toBeTruthy();
    expect(panel.getAllByText("No reveals in the last 30 days.")).toHaveLength(2);
    expect(rowItems()).toHaveLength(2);
    empty.unmount();

    const retry = vi.fn();
    mocks.useAdminContactRevealSummary.mockReturnValue({
      status: "error",
      data: null,
      error: { response: { status: 500, data: { error: "Summary unavailable." } } },
      retry,
    });
    const broken = renderPage();
    const alert = within(summaryPanel()).getByRole("alert");
    expect(alert.textContent).toContain("Summary unavailable.");
    fireEvent.click(within(alert).getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledTimes(1);
    // The reveal log below still renders its rows.
    expect(rowItems()).toHaveLength(2);
    broken.unmount();

    mocks.useAdminContactRevealSummary.mockReturnValue({
      status: "error",
      data: null,
      error: new Error("offline"),
      retry: vi.fn(),
    });
    renderPage();
    expect(within(summaryPanel()).getByRole("alert").textContent).toContain(
      "Couldn't load the summary. Please try again."
    );
  });

  it("renders each reveal row with viewer, seller, listing link and revealed time", () => {
    mocks.useAdminContactReveals.mockReturnValue(listSuccess());
    renderPage();

    const items = rowItems();
    expect(items).toHaveLength(2);

    const first = within(items[0]);
    const viewer = first.getByRole("link", { name: /Karim Ahmed/ });
    expect(viewer.getAttribute("href")).toBe("/admin/users/7");
    expect(viewer.querySelector("img").getAttribute("src")).toBe("/images/user-avatar.png");
    expect(within(viewer).getByText("Karim Ahmed")).toBeTruthy();
    expect(within(viewer).getByText("#7 · Tangail")).toBeTruthy();

    const seller = first.getByRole("link", { name: /Nusrat Jahan/ });
    expect(seller.getAttribute("href")).toBe("/admin/users/9");
    expect(seller.querySelector("img").getAttribute("src")).toBe(
      "https://example.test/nusrat.jpg"
    );
    expect(within(seller).getByText("Nusrat Jahan")).toBeTruthy();
    expect(within(seller).getByText("#9 · Dhaka")).toBeTruthy();

    const listing = first.getByRole("link", {
      name: "Open Produce listing #12 in a new tab",
    });
    expect(listing.getAttribute("href")).toBe("/produce/12");
    expect(listing.getAttribute("target")).toBe("_blank");
    expect(listing.getAttribute("rel")).toBe("noopener noreferrer");
    expect(listing.textContent).toContain("Produce listing #12");

    const revealed = first.getByText(formatShortDate(ROWS[0].created_at)).closest("time");
    expect(revealed.getAttribute("dateTime")).toBe(ROWS[0].created_at);
    expect(within(revealed).getByText(formatTime(ROWS[0].created_at))).toBeTruthy();

    // Missing viewer: fallback text instead of a profile link; equipment listing links to /equipment.
    const second = within(items[1]);
    expect(second.getByText("Account unavailable")).toBeTruthy();
    const sellerTwo = second.getByRole("link", { name: /Rashed Mia/ });
    expect(sellerTwo.getAttribute("href")).toBe("/admin/users/11");
    expect(within(sellerTwo).getByText("#11")).toBeTruthy();
    const equipment = second.getByRole("link", {
      name: "Open Equipment listing #204 in a new tab",
    });
    expect(equipment.getAttribute("href")).toBe("/equipment/204");
    expect(equipment.getAttribute("target")).toBe("_blank");
    expect(equipment.getAttribute("rel")).toBe("noopener noreferrer");
    expect(second.getAllByRole("link")).toHaveLength(2);
    expect(second.getByText(formatShortDate(ROWS[1].created_at))).toBeTruthy();
    expect(second.getByText(formatTime(ROWS[1].created_at))).toBeTruthy();
  });

  it("applies Viewer ID, Seller ID and the dates on submit (Apply filters or Enter) and resets to page 1", () => {
    mocks.useAdminContactReveals.mockReturnValue(listSuccess());
    renderPage("/admin/contact-reveals?page=2");

    fireEvent.change(viewerInput(), { target: { value: "7" } });
    fireEvent.change(sellerInput(), { target: { value: "9" } });
    fireEvent.change(fromInput(), { target: { value: "2026-12-01" } });
    fireEvent.change(toInput(), { target: { value: "2026-12-26" } });

    // Nothing changes until the form is submitted.
    expect(currentLocation()).toBe("/admin/contact-reveals?page=2");
    expect(lastQuery()).toEqual({
      viewerId: "",
      sellerId: "",
      type: "",
      from: "",
      to: "",
      page: 2,
    });

    fireEvent.click(applyButton());
    expect(currentLocation()).toBe(
      "/admin/contact-reveals?viewer_id=7&seller_id=9&from=2026-12-01&to=2026-12-26"
    );
    expect(lastQuery()).toEqual({
      viewerId: "7",
      sellerId: "9",
      type: "",
      from: "2026-12-01",
      to: "2026-12-26",
      page: 1,
    });

    // Enter in a field submits the same form.
    fireEvent.change(toInput(), { target: { value: "2026-12-20" } });
    fireEvent.submit(viewerInput().closest("form"));
    expect(currentLocation()).toBe(
      "/admin/contact-reveals?viewer_id=7&seller_id=9&from=2026-12-01&to=2026-12-20"
    );
    expect(lastQuery()).toEqual({
      viewerId: "7",
      sellerId: "9",
      type: "",
      from: "2026-12-01",
      to: "2026-12-20",
      page: 1,
    });

    // Submitting the same filters again changes nothing (no duplicate history entry / request).
    const calls = mocks.useAdminContactReveals.mock.calls.length;
    fireEvent.click(applyButton());
    expect(mocks.useAdminContactReveals.mock.calls.length).toBe(calls);
    expect(currentLocation()).toBe(
      "/admin/contact-reveals?viewer_id=7&seller_id=9&from=2026-12-01&to=2026-12-20"
    );

    // Invalid IDs are treated as no filter instead of being written to the URL.
    fireEvent.change(viewerInput(), { target: { value: "0" } });
    fireEvent.change(sellerInput(), { target: { value: "-3" } });
    fireEvent.click(applyButton());
    expect(currentLocation()).toBe("/admin/contact-reveals?from=2026-12-01&to=2026-12-20");
    expect(lastQuery()).toEqual({
      viewerId: "",
      sellerId: "",
      type: "",
      from: "2026-12-01",
      to: "2026-12-20",
      page: 1,
    });
  });

  it("applies the listing type select at once and writes the canonical query order", () => {
    mocks.useAdminContactReveals.mockReturnValue(listSuccess());
    renderPage(
      "/admin/contact-reveals?to=2026-12-26&type=produce&seller_id=9&from=2026-12-01&viewer_id=7&page=2"
    );

    fireEvent.change(typeSelect(), { target: { value: "equipment" } });
    expect(currentLocation()).toBe(
      "/admin/contact-reveals?viewer_id=7&seller_id=9&type=equipment&from=2026-12-01&to=2026-12-26"
    );
    expect(lastQuery()).toEqual({
      viewerId: "7",
      sellerId: "9",
      type: "equipment",
      from: "2026-12-01",
      to: "2026-12-26",
      page: 1,
    });

    fireEvent.change(typeSelect(), { target: { value: "" } });
    expect(currentLocation()).toBe(
      "/admin/contact-reveals?viewer_id=7&seller_id=9&from=2026-12-01&to=2026-12-26"
    );
    expect(lastQuery().type).toBe("");
  });

  it("validates From/To before changing the URL or fetching", () => {
    mocks.useAdminContactReveals.mockReturnValue(listSuccess());
    renderPage("/admin/contact-reveals?type=produce&page=2");

    fireEvent.change(fromInput(), { target: { value: "2026-12-26" } });
    fireEvent.change(toInput(), { target: { value: "2026-12-01" } });
    fireEvent.click(applyButton());

    expect(screen.getByRole("alert").textContent).toContain(
      "From date must be on or before To date."
    );
    expect(currentLocation()).toBe("/admin/contact-reveals?type=produce&page=2");
    // No query with the invalid range (or a reset page) was ever requested.
    expect(
      mocks.useAdminContactReveals.mock.calls.every(
        ([query]) =>
          query.type === "produce" && query.from === "" && query.to === "" && query.page === 2
      )
    ).toBe(true);
    expect(lastQuery()).toEqual({
      viewerId: "",
      sellerId: "",
      type: "produce",
      from: "",
      to: "",
      page: 2,
    });

    // Editing a date clears the message; a valid range then applies normally.
    fireEvent.change(toInput(), { target: { value: "2026-12-28" } });
    expect(screen.queryByRole("alert")).toBeNull();
    fireEvent.click(applyButton());
    expect(currentLocation()).toBe(
      "/admin/contact-reveals?type=produce&from=2026-12-26&to=2026-12-28"
    );
    expect(lastQuery()).toEqual({
      viewerId: "",
      sellerId: "",
      type: "produce",
      from: "2026-12-26",
      to: "2026-12-28",
      page: 1,
    });

    // Equal dates are a valid single-day range.
    fireEvent.change(toInput(), { target: { value: "2026-12-26" } });
    fireEvent.click(applyButton());
    expect(currentLocation()).toBe(
      "/admin/contact-reveals?type=produce&from=2026-12-26&to=2026-12-26"
    );
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("clears the URL, inputs and date message with Clear filters", () => {
    mocks.useAdminContactReveals.mockReturnValue(listSuccess());
    renderPage(
      "/admin/contact-reveals?viewer_id=7&seller_id=9&type=produce&from=2026-12-01&to=2026-12-26&page=2"
    );

    fireEvent.change(fromInput(), { target: { value: "2026-12-30" } });
    fireEvent.click(applyButton());
    expect(screen.getByRole("alert")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(currentLocation()).toBe("/admin/contact-reveals");
    expect(lastQuery()).toEqual({
      viewerId: "",
      sellerId: "",
      type: "",
      from: "",
      to: "",
      page: 1,
    });
    expect(viewerInput().value).toBe("");
    expect(sellerInput().value).toBe("");
    expect(typeSelect().value).toBe("");
    expect(fromInput().value).toBe("");
    expect(toInput().value).toBe("");
    expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("paginates with Previous and Next while keeping the active filters", () => {
    mocks.useAdminContactReveals.mockImplementation((filters) => ({
      status: "success",
      data: ROWS,
      pagination: { current_page: filters.page, per_page: 20, total: 43, last_page: 3 },
      error: null,
      retry: vi.fn(),
    }));
    renderPage("/admin/contact-reveals?type=produce");

    expect(screen.getByText("43 matching reveals, newest first")).toBeTruthy();
    expect(screen.getByText("Page 1 of 3")).toBeTruthy();
    const previous = () => screen.getByRole("button", { name: "Previous" });
    const next = () => screen.getByRole("button", { name: "Next" });
    expect(previous().disabled).toBe(true);
    expect(next().disabled).toBe(false);

    fireEvent.click(next());
    expect(currentLocation()).toBe("/admin/contact-reveals?type=produce&page=2");
    expect(lastQuery()).toEqual({
      viewerId: "",
      sellerId: "",
      type: "produce",
      from: "",
      to: "",
      page: 2,
    });
    expect(screen.getByText("Page 2 of 3")).toBeTruthy();

    fireEvent.click(next());
    expect(currentLocation()).toBe("/admin/contact-reveals?type=produce&page=3");
    expect(screen.getByText("Page 3 of 3")).toBeTruthy();
    expect(next().disabled).toBe(true);

    fireEvent.click(previous());
    expect(currentLocation()).toBe("/admin/contact-reveals?type=produce&page=2");
    expect(screen.getByText("Page 2 of 3")).toBeTruthy();
  });

  it("clamps a page past the end of a non-empty result to the last valid page with replace", async () => {
    mocks.useAdminContactReveals.mockImplementation((filters) =>
      filters.page > 1
        ? listSuccess([], { current_page: filters.page, per_page: 20, total: 12, last_page: 1 })
        : listSuccess(
            Array.from({ length: 12 }, (_, index) =>
              reveal({ id: 300 - index, listing_id: 100 + index })
            ),
            { current_page: 1, per_page: 20, total: 12, last_page: 1 }
          )
    );
    const router = renderRouter(
      ["/admin/contact-reveals", "/admin/contact-reveals?type=equipment&page=2"],
      1
    );

    expect(mocks.useAdminContactReveals.mock.calls[0][0]).toEqual({
      viewerId: "",
      sellerId: "",
      type: "equipment",
      from: "",
      to: "",
      page: 2,
    });

    await waitFor(() => expect(router.state.location.search).toBe("?type=equipment"));
    expect(lastQuery()).toEqual({
      viewerId: "",
      sellerId: "",
      type: "equipment",
      from: "",
      to: "",
      page: 1,
    });
    expect(within(listPanel()).queryByText("No reveals match these filters.")).toBeNull();
    expect(rowItems()).toHaveLength(12);
    expect(screen.getByText("12 matching reveals, newest first")).toBeTruthy();
    expect(screen.getByText("Page 1 of 1")).toBeTruthy();

    // The out-of-range entry was replaced (not pushed): Back returns to the earlier page.
    await act(async () => {
      await router.navigate(-1);
    });
    expect(router.state.location.pathname + router.state.location.search).toBe(
      "/admin/contact-reveals"
    );
  });

  it("shows the unfiltered and filtered empty states and singular counts", () => {
    mocks.useAdminContactReveals.mockReturnValue(
      listSuccess([], { current_page: 1, per_page: 20, total: 0, last_page: 1 })
    );
    const plain = renderPage();
    expect(within(listPanel()).getByText("No contact reveals yet.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
    expect(within(listPanel()).queryByRole("list")).toBeNull();
    plain.unmount();

    mocks.useAdminContactReveals.mockReturnValue(
      listSuccess([ROWS[0]], { current_page: 1, per_page: 20, total: 1, last_page: 1 })
    );
    const single = renderPage("/admin/contact-reveals?viewer_id=7");
    expect(screen.getByText("1 matching reveal, newest first")).toBeTruthy();
    expect(screen.getByText("Page 1 of 1")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Previous" }).disabled).toBe(true);
    expect(screen.getByRole("button", { name: "Next" }).disabled).toBe(true);
    single.unmount();

    mocks.useAdminContactReveals.mockReturnValue(
      listSuccess([], { current_page: 1, per_page: 20, total: 0, last_page: 1 })
    );
    const filtered = renderPage("/admin/contact-reveals?seller_id=9");
    expect(within(listPanel()).getByText("No reveals match these filters.")).toBeTruthy();
    expect(within(listPanel()).queryByText("No contact reveals yet.")).toBeNull();
    filtered.unmount();

    // A genuinely empty filter keeps its URL and page (no clamp, no extra request).
    mocks.useAdminContactReveals.mockReturnValue(
      listSuccess([], { current_page: 2, per_page: 20, total: 0, last_page: 1 })
    );
    renderPage("/admin/contact-reveals?viewer_id=7&page=2");
    expect(within(listPanel()).getByText("No reveals match these filters.")).toBeTruthy();
    expect(currentLocation()).toBe("/admin/contact-reveals?viewer_id=7&page=2");
    expect(lastQuery()).toEqual({
      viewerId: "7",
      sellerId: "",
      type: "",
      from: "",
      to: "",
      page: 2,
    });
  });

  it("shows the API error message with a retry button and falls back to the generic copy", () => {
    const retry = vi.fn();
    mocks.useAdminContactReveals.mockReturnValue({
      status: "error",
      data: null,
      pagination: null,
      error: { response: { status: 500, data: { error: "Reveals are unavailable." } } },
      retry,
    });
    const view = renderPage();

    const alert = within(listPanel()).getByRole("alert");
    expect(alert.textContent).toContain("Reveals are unavailable.");
    fireEvent.click(within(alert).getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledTimes(1);
    view.unmount();

    mocks.useAdminContactReveals.mockReturnValue({
      status: "error",
      data: null,
      pagination: null,
      error: new Error("offline"),
      retry: vi.fn(),
    });
    renderPage();
    expect(within(listPanel()).getByRole("alert").textContent).toContain(
      "Couldn't load contact reveals. Please try again."
    );
  });
});
