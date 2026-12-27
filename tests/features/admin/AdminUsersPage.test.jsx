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
import AdminUsersPage from "@/features/admin/pages/AdminUsersPage";

const mocks = vi.hoisted(() => ({ useAdminUsers: vi.fn() }));

vi.mock("@/features/admin/hooks/useAdminUsers", () => ({
  default: mocks.useAdminUsers,
}));

// Backend GET /api/admin/users row (AdminUserResource, BE-9.3).
const user = (overrides) => ({
  id: 7,
  name: "Karim Ahmed",
  avatar_url: null,
  district: "Tangail",
  member_since: "2026-01-15",
  email: "karim@example.test",
  phone: "+8801712345678",
  nid_masked: "********7890",
  has_nid: true,
  role: "user",
  suspended_at: null,
  last_active_at: "2026-12-26T10:00:00+00:00",
  created_at: "2026-01-15T08:00:00+00:00",
  produce_count: 3,
  equipment_count: 1,
  blog_count: 2,
  reports_filed_count: 1,
  reports_against_count: 2,
  contact_reveals_given_count: 4,
  contact_reveals_received_count: 5,
  ...overrides,
});

const ROWS = [
  user({
    id: 7,
    name: "Karim Ahmed",
    email: "karim@example.test",
    district: "Tangail",
  }),
  user({
    id: 4,
    name: "Nusrat Jahan",
    email: "nusrat@example.test",
    role: "admin",
    suspended_at: "2026-12-20T09:00:00+00:00",
    district: "Dhaka",
    avatar_url: "https://example.test/nusrat.jpg",
    last_active_at: null,
  }),
  user({
    id: 8,
    name: "Rashed Mia",
    email: "rashed@example.test",
    district: null,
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

function renderPage(entry = "/admin/users") {
  return render(
    <LanguageProvider>
      <MemoryRouter initialEntries={[entry]}>
        <LocationProbe />
        <Routes>
          <Route path="/admin/users" element={<AdminUsersPage />} />
          <Route
            path="/admin/users/:id"
            element={<div data-testid="user-detail-page">User detail</div>}
          />
        </Routes>
      </MemoryRouter>
    </LanguageProvider>
  );
}

function renderRouter(initialEntries, initialIndex = 0) {
  const router = createMemoryRouter(
    [
      { path: "/admin/users", element: <AdminUsersPage /> },
      {
        path: "/admin/users/:id",
        element: <div data-testid="user-detail-page">User detail</div>,
      },
    ],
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
const lastQuery = () => mocks.useAdminUsers.mock.calls.at(-1)[0];
const listPanel = () =>
  screen.getByRole("heading", { level: 2, name: "User accounts" }).closest("section");
const rowLinks = () => within(within(listPanel()).getByRole("list")).getAllByRole("link");
const searchInput = () => screen.getByLabelText("Search");
const searchButton = () => screen.getByRole("button", { name: "Search" });

// FE-9.5.2 / UI19: /admin/users lists users from GET /api/admin/users with search, role and
// suspended filters plus pagination synced to the URL query; rows link to the detail page.
describe("FE-9.5 AdminUsersPage", () => {
  beforeEach(() => {
    mocks.useAdminUsers.mockReset();
  });

  it("shows the heading, search form, filter selects and a loading skeleton", () => {
    mocks.useAdminUsers.mockReturnValue({
      status: "loading",
      data: null,
      pagination: null,
      error: null,
      retry: vi.fn(),
    });
    renderPage();

    const heading = screen.getByRole("heading", { level: 1, name: "Users" });
    expect(heading.className).toContain("font-display");
    expect(
      screen.getByText("Search accounts, check their details and manage suspensions.")
    ).toBeTruthy();

    expect(searchInput().getAttribute("type")).toBe("search");
    expect(searchInput().value).toBe("");
    expect(searchButton().getAttribute("type")).toBe("submit");

    const role = screen.getByLabelText("Role");
    expect(Array.from(role.options).map((option) => [option.value, option.textContent])).toEqual([
      ["", "All roles"],
      ["user", "User"],
      ["admin", "Admin"],
    ]);
    const status = screen.getByLabelText("Account status");
    expect(Array.from(status.options).map((option) => [option.value, option.textContent])).toEqual([
      ["", "All statuses"],
      ["1", "Suspended"],
      ["0", "Active"],
    ]);
    expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();

    const loading = screen.getByRole("status");
    expect(loading.getAttribute("aria-busy")).toBe("true");
    expect(loading.textContent).toContain("Loading users");
    expect(loading.querySelector(".animate-pulse")).toBeTruthy();
    expect(screen.queryByRole("list")).toBeNull();
    expect(mocks.useAdminUsers).toHaveBeenCalledWith({
      search: "",
      role: "",
      suspended: "",
      page: 1,
    });
  });

  it("reads search, role, suspended and page from the URL and ignores invalid values", () => {
    mocks.useAdminUsers.mockReturnValue(success());
    const first = renderPage("/admin/users?search=karim&role=admin&suspended=1&page=2");

    expect(lastQuery()).toEqual({ search: "karim", role: "admin", suspended: "1", page: 2 });
    expect(searchInput().value).toBe("karim");
    expect(screen.getByLabelText("Role").value).toBe("admin");
    expect(screen.getByLabelText("Account status").value).toBe("1");
    expect(screen.getByRole("button", { name: "Clear filters" })).toBeTruthy();
    expect(screen.getByText("43 matching users, newest first")).toBeTruthy();
    first.unmount();

    renderPage("/admin/users?search=%20%20&role=superadmin&suspended=yes&page=0");
    expect(lastQuery()).toEqual({ search: "", role: "", suspended: "", page: 1 });
    expect(searchInput().value).toBe("");
    expect(screen.getByLabelText("Role").value).toBe("");
    expect(screen.getByLabelText("Account status").value).toBe("");
    expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
    expect(screen.getByText("43 users, newest first")).toBeTruthy();
  });

  it("treats suspended=0 (active users) as a real filter", () => {
    mocks.useAdminUsers.mockReturnValue(success());
    renderPage("/admin/users?suspended=0");

    expect(lastQuery()).toEqual({ search: "", role: "", suspended: "0", page: 1 });
    expect(screen.getByLabelText("Account status").value).toBe("0");
    expect(screen.getByRole("button", { name: "Clear filters" })).toBeTruthy();
  });

  it("renders each user row with avatar, name, email, role, status, district, joined and last active", () => {
    mocks.useAdminUsers.mockReturnValue(success());
    renderPage();

    const links = rowLinks();
    expect(links).toHaveLength(3);

    expect(links[0].getAttribute("href")).toBe("/admin/users/7");
    expect(links[0].querySelector("img").getAttribute("src")).toBe("/images/user-avatar.png");
    const first = within(links[0]);
    expect(first.getByText("Karim Ahmed")).toBeTruthy();
    expect(first.getByText("#7")).toBeTruthy();
    expect(first.getByText("karim@example.test")).toBeTruthy();
    expect(first.getByText("User")).toBeTruthy();
    expect(first.getByText("Active")).toBeTruthy();
    expect(first.getByText("Tangail")).toBeTruthy();
    expect(first.getByText(formatShortDate(ROWS[0].created_at))).toBeTruthy();
    expect(first.getByText(formatShortDate(ROWS[0].last_active_at))).toBeTruthy();
    expect(first.getByText(formatTime(ROWS[0].last_active_at))).toBeTruthy();

    expect(links[1].getAttribute("href")).toBe("/admin/users/4");
    expect(links[1].querySelector("img").getAttribute("src")).toBe(
      "https://example.test/nusrat.jpg"
    );
    const second = within(links[1]);
    expect(second.getByText("Nusrat Jahan")).toBeTruthy();
    expect(second.getByText("Admin")).toBeTruthy();
    expect(second.getByText("Suspended")).toBeTruthy();
    expect(second.getByText("Dhaka")).toBeTruthy();
    expect(second.getByText("Never")).toBeTruthy();

    const third = within(links[2]);
    expect(third.getByText("Rashed Mia")).toBeTruthy();
    expect(third.getByText("—")).toBeTruthy();
  });

  it("navigates to the user detail page from a row", () => {
    mocks.useAdminUsers.mockReturnValue(success());
    renderPage();

    fireEvent.click(rowLinks()[0]);

    expect(screen.getByTestId("user-detail-page").textContent).toBe("User detail");
    expect(currentLocation()).toBe("/admin/users/7");
  });

  it("applies the search only on submit (Enter or the Search button) and resets to page 1", () => {
    mocks.useAdminUsers.mockReturnValue(success());
    renderPage("/admin/users?page=2");

    expect(lastQuery()).toEqual({ search: "", role: "", suspended: "", page: 2 });

    fireEvent.change(searchInput(), { target: { value: "  karim  " } });
    expect(searchInput().value).toBe("  karim  ");
    expect(currentLocation()).toBe("/admin/users?page=2");
    expect(lastQuery()).toEqual({ search: "", role: "", suspended: "", page: 2 });

    fireEvent.click(searchButton());
    expect(currentLocation()).toBe("/admin/users?search=karim");
    expect(lastQuery()).toEqual({ search: "karim", role: "", suspended: "", page: 1 });
    expect(searchInput().value).toBe("karim");

    // Enter in the search field submits the same form.
    fireEvent.change(searchInput(), { target: { value: "rashed" } });
    fireEvent.submit(searchInput().closest("form"));
    expect(currentLocation()).toBe("/admin/users?search=rashed");
    expect(lastQuery()).toEqual({ search: "rashed", role: "", suspended: "", page: 1 });

    // Submitting the same search again changes nothing (no duplicate history entry).
    const calls = mocks.useAdminUsers.mock.calls.length;
    fireEvent.click(searchButton());
    expect(mocks.useAdminUsers.mock.calls.length).toBe(calls);
    expect(currentLocation()).toBe("/admin/users?search=rashed");
  });

  it("writes role and account status changes to the URL (resetting the page) and Clear filters resets everything", () => {
    mocks.useAdminUsers.mockReturnValue(success());
    renderPage("/admin/users?search=karim&page=2");

    fireEvent.change(screen.getByLabelText("Role"), { target: { value: "admin" } });
    expect(currentLocation()).toBe("/admin/users?search=karim&role=admin");
    expect(lastQuery()).toEqual({ search: "karim", role: "admin", suspended: "", page: 1 });

    fireEvent.change(screen.getByLabelText("Account status"), { target: { value: "1" } });
    expect(currentLocation()).toBe("/admin/users?search=karim&role=admin&suspended=1");
    expect(lastQuery()).toEqual({ search: "karim", role: "admin", suspended: "1", page: 1 });

    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(currentLocation()).toBe("/admin/users");
    expect(lastQuery()).toEqual({ search: "", role: "", suspended: "", page: 1 });
    expect(searchInput().value).toBe("");
    expect(screen.getByLabelText("Role").value).toBe("");
    expect(screen.getByLabelText("Account status").value).toBe("");
    expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
  });

  it("paginates with Next and Previous while keeping the active filters", () => {
    mocks.useAdminUsers.mockImplementation((filters) => ({
      status: "success",
      data: ROWS,
      pagination: { current_page: filters.page, per_page: 20, total: 43, last_page: 3 },
      error: null,
      retry: vi.fn(),
    }));
    renderPage("/admin/users?role=admin");

    expect(screen.getByText("43 matching users, newest first")).toBeTruthy();
    expect(screen.getByText("Page 1 of 3")).toBeTruthy();
    const previous = () => screen.getByRole("button", { name: "Previous" });
    const next = () => screen.getByRole("button", { name: "Next" });
    expect(previous().disabled).toBe(true);
    expect(next().disabled).toBe(false);

    fireEvent.click(next());
    expect(currentLocation()).toBe("/admin/users?role=admin&page=2");
    expect(lastQuery()).toEqual({ search: "", role: "admin", suspended: "", page: 2 });
    expect(screen.getByText("Page 2 of 3")).toBeTruthy();

    fireEvent.click(next());
    expect(currentLocation()).toBe("/admin/users?role=admin&page=3");
    expect(screen.getByText("Page 3 of 3")).toBeTruthy();
    expect(next().disabled).toBe(true);

    fireEvent.click(previous());
    expect(currentLocation()).toBe("/admin/users?role=admin&page=2");
    expect(screen.getByText("Page 2 of 3")).toBeTruthy();
    expect(lastQuery()).toEqual({ search: "", role: "admin", suspended: "", page: 2 });
  });

  it("clamps a page past the end of a non-empty result to the last valid page with replace", async () => {
    mocks.useAdminUsers.mockImplementation((filters) =>
      filters.page > 1
        ? success([], { current_page: filters.page, per_page: 20, total: 12, last_page: 1 })
        : success(
            Array.from({ length: 12 }, (_, index) => user({ id: 300 - index })),
            { current_page: 1, per_page: 20, total: 12, last_page: 1 }
          )
    );
    const router = renderRouter(["/admin/users", "/admin/users?role=user&page=2"], 1);

    expect(mocks.useAdminUsers.mock.calls[0][0]).toEqual({
      search: "",
      role: "user",
      suspended: "",
      page: 2,
    });

    await waitFor(() => expect(router.state.location.search).toBe("?role=user"));
    expect(lastQuery()).toEqual({ search: "", role: "user", suspended: "", page: 1 });
    expect(screen.queryByText("No users match these filters.")).toBeNull();
    expect(rowLinks()).toHaveLength(12);
    expect(screen.getByText("12 matching users, newest first")).toBeTruthy();
    expect(screen.getByText("Page 1 of 1")).toBeTruthy();

    // The out-of-range entry was replaced (not pushed): Back returns to the earlier page.
    await act(async () => {
      await router.navigate(-1);
    });
    expect(router.state.location.pathname + router.state.location.search).toBe("/admin/users");
  });

  it("shows the unfiltered and filtered empty states and singular counts", () => {
    mocks.useAdminUsers.mockReturnValue(
      success([], { current_page: 1, per_page: 20, total: 0, last_page: 1 })
    );
    const plain = renderPage();
    expect(screen.getByText("No users yet.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
    expect(screen.queryByRole("list")).toBeNull();
    plain.unmount();

    mocks.useAdminUsers.mockReturnValue(
      success([ROWS[0]], { current_page: 1, per_page: 20, total: 1, last_page: 1 })
    );
    const single = renderPage("/admin/users?role=user");
    expect(screen.getByText("1 matching user, newest first")).toBeTruthy();
    expect(screen.getByText("Page 1 of 1")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Previous" }).disabled).toBe(true);
    expect(screen.getByRole("button", { name: "Next" }).disabled).toBe(true);
    single.unmount();

    mocks.useAdminUsers.mockReturnValue(
      success([], { current_page: 1, per_page: 20, total: 0, last_page: 1 })
    );
    const filtered = renderPage("/admin/users?suspended=1");
    expect(screen.getByText("No users match these filters.")).toBeTruthy();
    expect(screen.queryByText("No users yet.")).toBeNull();
    filtered.unmount();

    // A genuinely empty filter keeps its URL and page (no clamp, no extra request).
    mocks.useAdminUsers.mockReturnValue(
      success([], { current_page: 2, per_page: 20, total: 0, last_page: 1 })
    );
    renderPage("/admin/users?search=zzz&page=2");
    expect(screen.getByText("No users match these filters.")).toBeTruthy();
    expect(currentLocation()).toBe("/admin/users?search=zzz&page=2");
    expect(lastQuery()).toEqual({ search: "zzz", role: "", suspended: "", page: 2 });
  });

  it("shows the API error message with a retry button and falls back to the generic copy", () => {
    const retry = vi.fn();
    mocks.useAdminUsers.mockReturnValue({
      status: "error",
      data: null,
      pagination: null,
      error: { response: { status: 500, data: { error: "Users are unavailable." } } },
      retry,
    });
    const view = renderPage();

    let alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("Users are unavailable.");
    fireEvent.click(within(alert).getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledTimes(1);
    view.unmount();

    mocks.useAdminUsers.mockReturnValue({
      status: "error",
      data: null,
      pagination: null,
      error: new Error("offline"),
      retry: vi.fn(),
    });
    renderPage();
    alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("Couldn't load users. Please try again.");
  });
});
