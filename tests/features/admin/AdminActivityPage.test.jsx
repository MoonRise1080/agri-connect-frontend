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
import AdminActivityPage from "@/features/admin/pages/AdminActivityPage";

const mocks = vi.hoisted(() => ({ useAdminActions: vi.fn() }));

vi.mock("@/features/admin/hooks/useAdminActions", () => ({
  default: mocks.useAdminActions,
}));

// Backend UserPublicResource for the admin who acted.
const actor = (overrides) => ({
  id: 1,
  name: "Sadia Rahman",
  avatar_url: null,
  district: "Dhaka",
  member_since: "2025-12-01",
  ...overrides,
});

// Backend AdminActionResource row (BE-9.6.1).
const actionRow = (overrides) => ({
  id: 101,
  admin: actor(),
  action: "user_suspended",
  target_type: "user",
  target_id: 7,
  target_label: "Karim Ahmed",
  reason: "Repeated spam listings.",
  meta: null,
  created_at: "2026-12-26T10:00:00+00:00",
  ...overrides,
});

const ROWS = [
  actionRow(),
  actionRow({
    id: 102,
    admin: actor({
      id: 4,
      name: "Nusrat Jahan",
      avatar_url: "https://example.test/nusrat.jpg",
      district: "Sylhet",
    }),
    action: "produce_deleted",
    target_type: "produce",
    target_id: 12,
    target_label: "Fresh Rice",
    reason: null,
    created_at: "2026-12-25T08:30:00+00:00",
  }),
  actionRow({
    id: 103,
    admin: null,
    action: "blog_deleted",
    target_type: "blog",
    target_id: 31,
    target_label: "Rice prices this week",
    reason: "Outdated advice.",
    created_at: "2026-12-24T09:00:00+00:00",
  }),
  actionRow({
    id: 104,
    admin: actor({ id: 2, name: "Tanvir Hasan", district: "Rajshahi" }),
    action: "future_action",
    target_type: "equipment",
    target_id: 204,
    target_label: "Sonalika Tractor",
    reason: null,
    created_at: "2026-12-23T09:00:00+00:00",
  }),
];

const PAGINATION = { current_page: 1, per_page: 20, total: 43, last_page: 3 };

const success = (data = ROWS, pagination = PAGINATION) => ({
  status: "success",
  data,
  pagination,
  error: null,
  retry: vi.fn(),
});

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{`${location.pathname}${location.search}`}</div>;
}

function renderPage(entry = "/admin/activity") {
  return render(
    <LanguageProvider>
      <MemoryRouter initialEntries={[entry]}>
        <LocationProbe />
        <Routes>
          <Route path="/admin/activity" element={<AdminActivityPage />} />
        </Routes>
      </MemoryRouter>
    </LanguageProvider>
  );
}

function renderRouter(initialEntries, initialIndex = 0) {
  const router = createMemoryRouter(
    [{ path: "/admin/activity", element: <AdminActivityPage /> }],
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
const lastQuery = () => mocks.useAdminActions.mock.calls.at(-1)[0];
const listPanel = () =>
  screen.getByRole("heading", { level: 2, name: "Audit log" }).closest("section");
const rowItems = () => within(listPanel()).getAllByRole("listitem");
const actionSelect = () => screen.getByLabelText("Action");
const adminInput = () => screen.getByLabelText("Admin ID");
const applyButton = () => screen.getByRole("button", { name: "Apply filters" });

// FE-9.7.3 / UI21: /admin/activity is a read-only audit table from GET /api/admin/actions
// with action and admin filters in the URL plus pagination.
describe("FE-9.7 AdminActivityPage", () => {
  beforeEach(() => {
    mocks.useAdminActions.mockReset();
  });

  it("shows the heading, action/admin filters and a loading skeleton", () => {
    mocks.useAdminActions.mockReturnValue({
      status: "loading",
      data: null,
      pagination: null,
      error: null,
      retry: vi.fn(),
    });
    renderPage();

    const heading = screen.getByRole("heading", { level: 1, name: "Activity" });
    expect(heading.className).toContain("font-display");
    expect(
      screen.getByText(
        "A read-only log of direct admin actions. Report decisions are recorded on each report."
      )
    ).toBeTruthy();

    expect(
      Array.from(actionSelect().options).map((option) => [option.value, option.textContent])
    ).toEqual([
      ["", "All actions"],
      ["user_suspended", "Suspended user"],
      ["user_unsuspended", "Unsuspended user"],
      ["produce_deleted", "Deleted produce listing"],
      ["equipment_deleted", "Deleted equipment listing"],
      ["blog_deleted", "Deleted blog post"],
    ]);
    expect(adminInput().getAttribute("type")).toBe("number");
    expect(adminInput().getAttribute("min")).toBe("1");
    expect(adminInput().value).toBe("");
    expect(adminInput().getAttribute("placeholder")).toBe("Any admin");
    expect(applyButton().getAttribute("type")).toBe("submit");
    expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();

    const loading = within(listPanel()).getByRole("status");
    expect(loading.getAttribute("aria-busy")).toBe("true");
    expect(loading.textContent).toContain("Loading activity…");
    expect(loading.querySelector(".animate-pulse")).toBeTruthy();
    expect(within(listPanel()).queryByRole("list")).toBeNull();

    expect(mocks.useAdminActions).toHaveBeenCalledWith({ action: "", adminId: "", page: 1 });
  });

  it("reads action, admin_id and page from the URL and ignores invalid values", () => {
    mocks.useAdminActions.mockReturnValue(success());
    const first = renderPage("/admin/activity?action=user_suspended&admin_id=4&page=2");

    expect(lastQuery()).toEqual({ action: "user_suspended", adminId: "4", page: 2 });
    expect(actionSelect().value).toBe("user_suspended");
    expect(adminInput().value).toBe("4");
    expect(screen.getByRole("button", { name: "Clear filters" })).toBeTruthy();
    first.unmount();

    renderPage("/admin/activity?action=nope&admin_id=abc&page=0");
    expect(lastQuery()).toEqual({ action: "", adminId: "", page: 1 });
    expect(actionSelect().value).toBe("");
    expect(adminInput().value).toBe("");
    expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
    expect(screen.getByText("43 actions, newest first")).toBeTruthy();
  });

  it("treats admin_id=0 as invalid", () => {
    mocks.useAdminActions.mockReturnValue(success());
    renderPage("/admin/activity?admin_id=0&page=2");

    expect(lastQuery()).toEqual({ action: "", adminId: "", page: 2 });
    expect(adminInput().value).toBe("");
    expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
  });

  it("renders the read-only audit rows: admin link, action label, target, reason and time", () => {
    mocks.useAdminActions.mockReturnValue(success());
    renderPage();

    expect(screen.getByText("43 actions, newest first")).toBeTruthy();
    const items = rowItems();
    expect(items).toHaveLength(4);

    const first = within(items[0]);
    const admin = first.getByRole("link", { name: /Sadia Rahman/ });
    expect(admin.getAttribute("href")).toBe("/admin/users/1");
    expect(admin.querySelector("img").getAttribute("src")).toBe("/images/user-avatar.png");
    expect(within(admin).getByText("Sadia Rahman")).toBeTruthy();
    expect(within(admin).getByText("#1 · Dhaka")).toBeTruthy();
    expect(first.getByText("Suspended user")).toBeTruthy();
    expect(first.getByText("User #7")).toBeTruthy();
    expect(first.getByText("Karim Ahmed")).toBeTruthy();
    expect(first.getByText("Repeated spam listings.")).toBeTruthy();
    const when = first.getByText(formatShortDate(ROWS[0].created_at)).closest("time");
    expect(when.getAttribute("dateTime")).toBe(ROWS[0].created_at);
    expect(within(when).getByText(formatTime(ROWS[0].created_at))).toBeTruthy();

    const second = within(items[1]);
    const adminTwo = second.getByRole("link", { name: /Nusrat Jahan/ });
    expect(adminTwo.getAttribute("href")).toBe("/admin/users/4");
    expect(adminTwo.querySelector("img").getAttribute("src")).toBe(
      "https://example.test/nusrat.jpg"
    );
    expect(within(adminTwo).getByText("#4 · Sylhet")).toBeTruthy();
    expect(second.getByText("Deleted produce listing")).toBeTruthy();
    expect(second.getByText("Produce listing #12")).toBeTruthy();
    expect(second.getByText("Fresh Rice")).toBeTruthy();
    expect(second.getByText("—")).toBeTruthy();
    expect(second.getByText(formatShortDate(ROWS[1].created_at))).toBeTruthy();

    // A missing admin shows the fallback; target and reason are plain text (no links/buttons).
    const third = within(items[2]);
    expect(third.getByText("Account unavailable")).toBeTruthy();
    expect(third.queryByRole("link")).toBeNull();
    expect(third.getByText("Deleted blog post")).toBeTruthy();
    expect(third.getByText("Blog post #31")).toBeTruthy();
    expect(third.getByText("Rice prices this week")).toBeTruthy();
    expect(third.getByText("Outdated advice.")).toBeTruthy();

    // Unknown action and target values pass through unchanged.
    const fourth = within(items[3]);
    expect(fourth.getByText("future_action")).toBeTruthy();
    expect(fourth.getByText("Equipment listing #204")).toBeTruthy();
    expect(fourth.getByText("Sonalika Tractor")).toBeTruthy();

    // Read-only: only the admin profile link; no edit/delete controls anywhere in the rows
    // (the only buttons in the panel are the pagination Previous/Next controls).
    expect(within(items[0]).getAllByRole("link")).toHaveLength(1);
    expect(
      within(within(listPanel()).getByRole("list")).queryAllByRole("button")
    ).toHaveLength(0);
    expect(within(listPanel()).queryByText("Edit")).toBeNull();
    expect(within(listPanel()).queryByText("Delete")).toBeNull();
  });

  it("applies the action select at once and the Admin ID on submit (Apply filters or Enter)", () => {
    mocks.useAdminActions.mockReturnValue(success());
    renderPage("/admin/activity?page=2");

    fireEvent.change(actionSelect(), { target: { value: "user_suspended" } });
    expect(currentLocation()).toBe("/admin/activity?action=user_suspended");
    expect(lastQuery()).toEqual({ action: "user_suspended", adminId: "", page: 1 });

    fireEvent.change(adminInput(), { target: { value: "4" } });
    expect(currentLocation()).toBe("/admin/activity?action=user_suspended");
    fireEvent.click(applyButton());
    expect(currentLocation()).toBe("/admin/activity?action=user_suspended&admin_id=4");
    expect(lastQuery()).toEqual({ action: "user_suspended", adminId: "4", page: 1 });

    // Enter in the Admin ID field submits the same form.
    fireEvent.change(adminInput(), { target: { value: "5" } });
    fireEvent.submit(adminInput().closest("form"));
    expect(currentLocation()).toBe("/admin/activity?action=user_suspended&admin_id=5");
    expect(lastQuery()).toEqual({ action: "user_suspended", adminId: "5", page: 1 });

    // Submitting the same filters again changes nothing (no duplicate history entry / request).
    const calls = mocks.useAdminActions.mock.calls.length;
    fireEvent.click(applyButton());
    expect(mocks.useAdminActions.mock.calls.length).toBe(calls);
    expect(currentLocation()).toBe("/admin/activity?action=user_suspended&admin_id=5");

    // An invalid id is treated as no filter; clearing the action leaves only the remaining filter.
    fireEvent.change(adminInput(), { target: { value: "0" } });
    fireEvent.click(applyButton());
    expect(currentLocation()).toBe("/admin/activity?action=user_suspended");
    expect(lastQuery()).toEqual({ action: "user_suspended", adminId: "", page: 1 });

    fireEvent.change(actionSelect(), { target: { value: "" } });
    expect(currentLocation()).toBe("/admin/activity");
    expect(lastQuery()).toEqual({ action: "", adminId: "", page: 1 });
  });

  it("resets the URL, inputs and drafts with Clear filters", () => {
    mocks.useAdminActions.mockReturnValue(success());
    renderPage("/admin/activity?action=blog_deleted&admin_id=3&page=2");

    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(currentLocation()).toBe("/admin/activity");
    expect(lastQuery()).toEqual({ action: "", adminId: "", page: 1 });
    expect(actionSelect().value).toBe("");
    expect(adminInput().value).toBe("");
    expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
  });

  it("paginates with Previous and Next while keeping the active filters", () => {
    mocks.useAdminActions.mockImplementation((filters) => ({
      status: "success",
      data: ROWS,
      pagination: { current_page: filters.page, per_page: 20, total: 43, last_page: 3 },
      error: null,
      retry: vi.fn(),
    }));
    renderPage("/admin/activity?admin_id=4");

    expect(screen.getByText("43 matching actions, newest first")).toBeTruthy();
    expect(screen.getByText("Page 1 of 3")).toBeTruthy();
    const previous = () => screen.getByRole("button", { name: "Previous" });
    const next = () => screen.getByRole("button", { name: "Next" });
    expect(previous().disabled).toBe(true);
    expect(next().disabled).toBe(false);

    fireEvent.click(next());
    expect(currentLocation()).toBe("/admin/activity?admin_id=4&page=2");
    expect(lastQuery()).toEqual({ action: "", adminId: "4", page: 2 });
    expect(screen.getByText("Page 2 of 3")).toBeTruthy();

    fireEvent.click(next());
    expect(currentLocation()).toBe("/admin/activity?admin_id=4&page=3");
    expect(screen.getByText("Page 3 of 3")).toBeTruthy();
    expect(next().disabled).toBe(true);

    fireEvent.click(previous());
    expect(currentLocation()).toBe("/admin/activity?admin_id=4&page=2");
    expect(screen.getByText("Page 2 of 3")).toBeTruthy();
  });

  it("clamps a page past the end of a non-empty result to the last valid page with replace", async () => {
    mocks.useAdminActions.mockImplementation((filters) =>
      filters.page > 1
        ? success([], { current_page: filters.page, per_page: 20, total: 12, last_page: 1 })
        : success(
            Array.from({ length: 12 }, (_, index) =>
              actionRow({ id: 200 - index, target_id: 500 + index })
            ),
            { current_page: 1, per_page: 20, total: 12, last_page: 1 }
          )
    );
    const router = renderRouter(
      ["/admin/activity", "/admin/activity?action=user_suspended&page=2"],
      1
    );

    expect(mocks.useAdminActions.mock.calls[0][0]).toEqual({
      action: "user_suspended",
      adminId: "",
      page: 2,
    });

    await waitFor(() => expect(router.state.location.search).toBe("?action=user_suspended"));
    expect(lastQuery()).toEqual({ action: "user_suspended", adminId: "", page: 1 });
    expect(within(listPanel()).queryByText("No actions match these filters.")).toBeNull();
    expect(rowItems()).toHaveLength(12);
    expect(screen.getByText("12 matching actions, newest first")).toBeTruthy();
    expect(screen.getByText("Page 1 of 1")).toBeTruthy();

    // The out-of-range entry was replaced (not pushed): Back returns to the earlier page.
    await act(async () => {
      await router.navigate(-1);
    });
    expect(router.state.location.pathname + router.state.location.search).toBe(
      "/admin/activity"
    );
  });

  it("shows the unfiltered and filtered empty states and singular counts", () => {
    mocks.useAdminActions.mockReturnValue(
      success([], { current_page: 1, per_page: 20, total: 0, last_page: 1 })
    );
    const plain = renderPage();
    expect(within(listPanel()).getByText("No admin actions recorded yet.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
    expect(within(listPanel()).queryByRole("list")).toBeNull();
    plain.unmount();

    mocks.useAdminActions.mockReturnValue(
      success([ROWS[0]], { current_page: 1, per_page: 20, total: 1, last_page: 1 })
    );
    const single = renderPage("/admin/activity?action=user_suspended");
    expect(screen.getByText("1 matching action, newest first")).toBeTruthy();
    expect(screen.getByText("Page 1 of 1")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Previous" }).disabled).toBe(true);
    expect(screen.getByRole("button", { name: "Next" }).disabled).toBe(true);
    single.unmount();

    mocks.useAdminActions.mockReturnValue(
      success([], { current_page: 1, per_page: 20, total: 0, last_page: 1 })
    );
    const filtered = renderPage("/admin/activity?action=user_suspended");
    expect(within(listPanel()).getByText("No actions match these filters.")).toBeTruthy();
    expect(within(listPanel()).queryByText("No admin actions recorded yet.")).toBeNull();
    filtered.unmount();

    // A genuinely empty filter keeps its URL and page (no clamp, no extra request).
    mocks.useAdminActions.mockReturnValue(
      success([], { current_page: 2, per_page: 20, total: 0, last_page: 1 })
    );
    renderPage("/admin/activity?admin_id=4&page=2");
    expect(within(listPanel()).getByText("No actions match these filters.")).toBeTruthy();
    expect(currentLocation()).toBe("/admin/activity?admin_id=4&page=2");
    expect(lastQuery()).toEqual({ action: "", adminId: "4", page: 2 });
  });

  it("shows the API error message with a retry button and falls back to the generic copy", () => {
    const retry = vi.fn();
    mocks.useAdminActions.mockReturnValue({
      status: "error",
      data: null,
      pagination: null,
      error: { response: { status: 500, data: { error: "Activity is unavailable." } } },
      retry,
    });
    const view = renderPage();

    const alert = within(listPanel()).getByRole("alert");
    expect(alert.textContent).toContain("Activity is unavailable.");
    fireEvent.click(within(alert).getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledTimes(1);
    view.unmount();

    mocks.useAdminActions.mockReturnValue({
      status: "error",
      data: null,
      pagination: null,
      error: new Error("offline"),
      retry: vi.fn(),
    });
    renderPage();
    expect(within(listPanel()).getByRole("alert").textContent).toContain(
      "Couldn't load activity. Please try again."
    );
  });
});
