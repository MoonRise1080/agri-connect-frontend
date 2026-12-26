import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { ThemeContext } from "@/context/themeContext";
import LanguageProvider from "@/i18n/LanguageProvider";
import AdminLayout from "@/features/admin/layout/AdminLayout";

const mocks = vi.hoisted(() => ({ useAuth: vi.fn() }));

vi.mock("@/context/authContext", () => ({ useAuth: mocks.useAuth }));

const NAV_LINKS = [
  ["Overview", "/admin"],
  ["Reports", "/admin/reports"],
  ["Users", "/admin/users"],
  ["Produce", "/admin/produce"],
  ["Equipment", "/admin/equipment"],
  ["Blog", "/admin/blog"],
  ["Contact reveals", "/admin/contact-reveals"],
  ["Activity", "/admin/activity"],
];

const ADMIN_AVATAR = "https://example.test/admin.jpg";

const adminAuth = (overrides = {}) => ({
  isAuthenticated: true,
  loading: false,
  user: {
    id: 4,
    name: "Nusrat Jahan",
    email: "nusrat@example.com",
    avatar_url: ADMIN_AVATAR,
    is_admin: true,
  },
  logout: vi.fn().mockResolvedValue(undefined),
  ...overrides,
});

function renderLayout({
  entry = "/admin",
  auth = adminAuth(),
  theme = "light",
  toggleTheme = vi.fn(),
} = {}) {
  mocks.useAuth.mockReturnValue(auth);
  const router = createMemoryRouter(
    [
      {
        path: "/admin",
        element: <AdminLayout />,
        children: [
          { index: true, element: <div data-testid="outlet-overview">Overview page</div> },
          { path: "reports", element: <div data-testid="outlet-reports">Reports page</div> },
          { path: "reports/:id", element: <div data-testid="outlet-report-detail">Report detail page</div> },
          { path: "users", element: <div data-testid="outlet-users">Users page</div> },
          { path: "users/:id", element: <div data-testid="outlet-user-detail">User detail page</div> },
          { path: "produce", element: <div data-testid="outlet-produce">Produce page</div> },
          { path: "equipment", element: <div data-testid="outlet-equipment">Equipment page</div> },
          { path: "blog", element: <div data-testid="outlet-blog">Blog page</div> },
          { path: "contact-reveals", element: <div data-testid="outlet-reveals">Contact reveals page</div> },
          { path: "activity", element: <div data-testid="outlet-activity">Activity page</div> },
        ],
      },
      { path: "/", element: <div data-testid="home-page">Home page</div> },
    ],
    { initialEntries: [entry] }
  );
  const utils = render(
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      <LanguageProvider>
        <RouterProvider router={router} />
      </LanguageProvider>
    </ThemeContext.Provider>
  );
  return { ...utils, router, auth, toggleTheme };
}

const linkPairs = (links) =>
  links.map((link) => [link.textContent.trim(), link.getAttribute("href")]);

async function openAccountMenu() {
  const trigger = screen.getByRole("button", { name: "Account menu" });
  fireEvent.keyDown(trigger, { key: "Enter" });
  const menu = await screen.findByRole("menu");
  return { trigger, menu };
}

// FE-9.1.4 / UI16 + UI23, refined 2026-12-26: own admin shell — deep green rail with a
// translucent active highlight, near-white workspace with a slim breadcrumb top bar and
// the account menu (Back to site + Logout), no market Navbar/Footer/canvas/pattern.
describe("FE-9.1 AdminLayout shell", () => {
  beforeEach(() => {
    mocks.useAuth.mockReset();
  });

  it("renders the deep-green rail with all planned links, a near-white workspace and no market chrome or pattern tiles", () => {
    const { container } = renderLayout();

    const rail = screen.getByRole("complementary");
    expect(rail.tagName).toBe("ASIDE");
    expect(rail.id).toBe("admin-sidebar");
    expect(rail.className).toContain("bg-brand-800");
    expect(rail.className).toContain("dark:bg-surface");
    expect(rail.className).toContain("dark:border-gray-200");
    expect(rail.className).toContain("text-white");
    expect(within(rail).getByText("AgriConnect")).toBeTruthy();
    expect(within(rail).getByText("Admin console")).toBeTruthy();

    const nav = within(rail).getByRole("navigation", { name: "Admin navigation" });
    expect(linkPairs(within(nav).getAllByRole("link"))).toEqual(NAV_LINKS);
    expect(within(nav).getByText("Content")).toBeTruthy();

    // Workspace uses the near-white admin workspace token and the product prose font.
    const root = container.firstElementChild;
    expect(root.className).toContain("bg-workspace");
    expect(root.className).not.toContain("bg-canvas");
    expect(root.className).not.toContain("bg-gray-50");
    expect(root.className).toContain("font-prose");
    const main = screen.getByRole("main");
    expect(main.className).not.toContain("bg-gradient-to-b");

    // No market Footer and no SVG pattern tiles.
    expect(screen.queryByRole("contentinfo")).toBeNull();
    expect(container.querySelector("svg pattern")).toBeNull();
  });

  it("marks the current section with aria-current and a soft translucent highlight, keeping Overview active only on /admin", () => {
    const first = renderLayout({ entry: "/admin" });
    let nav = screen.getByRole("navigation", { name: "Admin navigation" });
    const overview = within(nav).getByRole("link", { name: "Overview" });
    const reports = within(nav).getByRole("link", { name: "Reports" });
    expect(overview.getAttribute("aria-current")).toBe("page");
    expect(overview.classList.contains("bg-white/15")).toBe(true);
    expect(overview.classList.contains("text-white")).toBe(true);
    expect(overview.classList.contains("bg-white")).toBe(false);
    expect(overview.className).not.toContain("text-brand-800");
    expect(reports.getAttribute("aria-current")).toBeNull();
    expect(reports.className).toContain("text-white/75");
    expect(reports.classList.contains("bg-white/15")).toBe(false);
    first.unmount();

    const second = renderLayout({ entry: "/admin/reports" });
    nav = screen.getByRole("navigation", { name: "Admin navigation" });
    expect(within(nav).getByRole("link", { name: "Reports" }).getAttribute("aria-current")).toBe("page");
    expect(within(nav).getByRole("link", { name: "Reports" }).classList.contains("bg-white/15")).toBe(true);
    expect(within(nav).getByRole("link", { name: "Overview" }).getAttribute("aria-current")).toBeNull();
    expect(within(nav).getByRole("link", { name: "Overview" }).classList.contains("bg-white/15")).toBe(false);
    second.unmount();

    renderLayout({ entry: "/admin/users/12" });
    nav = screen.getByRole("navigation", { name: "Admin navigation" });
    expect(within(nav).getByRole("link", { name: "Users" }).getAttribute("aria-current")).toBe("page");
    expect(within(nav).getByRole("link", { name: "Users" }).classList.contains("bg-white/15")).toBe(true);
    expect(within(nav).getByRole("link", { name: "Overview" }).getAttribute("aria-current")).toBeNull();
  });

  it("renders breadcrumbs for the current route inside the slim bordered top bar", () => {
    renderLayout({ entry: "/admin" });
    const banner = screen.getByRole("banner");
    const nav = within(banner).getByRole("navigation", { name: "Breadcrumb" });
    let crumbs = within(nav).getAllByRole("listitem");
    expect(crumbs.map((item) => item.textContent.trim())).toEqual(["Admin", "Overview"]);
    expect(within(crumbs[0]).getByRole("link", { name: "Admin" }).getAttribute("href")).toBe("/admin");
    expect(within(crumbs[1]).queryByRole("link")).toBeNull();
    expect(crumbs[1].querySelector('[aria-current="page"]').textContent).toBe("Overview");
    expect(within(nav).getAllByRole("listitem")).toHaveLength(2);
  });

  it("builds section and detail breadcrumbs with links back to the parent list", () => {
    const reportsView = renderLayout({ entry: "/admin/reports" });
    const nav = () => screen.getByRole("navigation", { name: "Breadcrumb" });
    let crumbs = within(nav()).getAllByRole("listitem");
    expect(crumbs.map((item) => item.textContent.trim())).toEqual(["Admin", "Reports"]);
    expect(crumbs[1].querySelector('[aria-current="page"]').textContent).toBe("Reports");
    expect(within(crumbs[1]).queryByRole("link")).toBeNull();
    reportsView.unmount();

    const reportView = renderLayout({ entry: "/admin/reports/51" });
    crumbs = within(nav()).getAllByRole("listitem");
    expect(crumbs.map((item) => item.textContent.trim())).toEqual(["Admin", "Reports", "Report #51"]);
    expect(within(crumbs[1]).getByRole("link", { name: "Reports" }).getAttribute("href")).toBe(
      "/admin/reports"
    );
    expect(crumbs[2].querySelector('[aria-current="page"]').textContent).toBe("Report #51");
    expect(within(crumbs[2]).queryByRole("link")).toBeNull();
    reportView.unmount();

    const userView = renderLayout({ entry: "/admin/users/12" });
    crumbs = within(nav()).getAllByRole("listitem");
    expect(crumbs.map((item) => item.textContent.trim())).toEqual(["Admin", "Users", "User #12"]);
    expect(within(crumbs[1]).getByRole("link", { name: "Users" }).getAttribute("href")).toBe(
      "/admin/users"
    );
    expect(crumbs[2].querySelector('[aria-current="page"]').textContent).toBe("User #12");
    userView.unmount();

    renderLayout({ entry: "/admin/contact-reveals" });
    crumbs = within(nav()).getAllByRole("listitem");
    expect(crumbs.map((item) => item.textContent.trim())).toEqual(["Admin", "Contact reveals"]);
    expect(crumbs[1].querySelector('[aria-current="page"]').textContent).toBe("Contact reveals");
  });

  it("hides and shows the desktop sidebar from the top-bar button", () => {
    renderLayout();

    const hide = screen.getByRole("button", { name: "Hide sidebar" });
    expect(hide.getAttribute("aria-expanded")).toBe("true");
    expect(hide.getAttribute("aria-controls")).toBe("admin-sidebar");
    expect(hide.className).toContain("lg:inline-flex");
    expect(hide.getAttribute("title")).toBe("Hide sidebar");
    expect(screen.getByRole("complementary").id).toBe("admin-sidebar");

    fireEvent.click(hide);

    expect(screen.queryByRole("complementary")).toBeNull();
    const show = screen.getByRole("button", { name: "Show sidebar" });
    expect(show.getAttribute("aria-expanded")).toBe("false");
    expect(show.getAttribute("title")).toBe("Show sidebar");

    fireEvent.click(show);

    expect(screen.getByRole("complementary").id).toBe("admin-sidebar");
    expect(screen.getByRole("button", { name: "Hide sidebar" }).getAttribute("aria-expanded")).toBe(
      "true"
    );
  });

  it("offers a light/dark theme toggle in the top bar that flips the shared theme", () => {
    const toggleTheme = vi.fn();
    const lightView = renderLayout({ entry: "/admin", theme: "light", toggleTheme });
    const banner = screen.getByRole("banner");
    const toDark = within(banner).getByRole("button", { name: "Switch to dark mode" });
    expect(toDark.getAttribute("title")).toBe("Switch to dark mode");
    expect(toDark.querySelector("svg")).toBeTruthy();
    fireEvent.click(toDark);
    expect(toggleTheme).toHaveBeenCalledTimes(1);
    lightView.unmount();

    const darkView = renderLayout({ entry: "/admin", theme: "dark", toggleTheme: vi.fn() });
    const toLight = within(screen.getByRole("banner")).getByRole("button", {
      name: "Switch to light mode",
    });
    expect(toLight.getAttribute("title")).toBe("Switch to light mode");
    expect(toLight.querySelector("svg")).toBeTruthy();
    darkView.unmount();
  });

  it("shows a slim top bar with the breadcrumb trail, admin avatar in the account menu trigger, and the page inside <main>", () => {
    const { container } = renderLayout({ entry: "/admin/reports" });

    const banner = screen.getByRole("banner");
    expect(banner.className).toContain("h-12");
    expect(banner.className).toContain("bg-workspace");
    expect(banner.className).toContain("border-b");
    expect(banner.className).toContain("border-gray-200");
    expect(banner.className).not.toContain("bg-canvas");
    expect(banner.className).not.toContain("bg-gray-50");
    expect(banner.querySelector(".max-w-7xl")).toBeTruthy();
    expect(within(banner).getByRole("navigation", { name: "Breadcrumb" })).toBeTruthy();

    const trigger = within(banner).getByRole("button", { name: "Account menu" });
    expect(trigger.getAttribute("aria-haspopup")).toBe("menu");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(trigger.querySelector("img").getAttribute("src")).toBe(ADMIN_AVATAR);
    expect(trigger.textContent).toContain("Nusrat Jahan");
    expect(screen.queryByRole("menu")).toBeNull();

    // Back to site and Logout live in the account menu, not as loose bar controls.
    expect(within(banner).queryByRole("link", { name: "Back to site" })).toBeNull();
    expect(within(banner).queryByRole("button", { name: "Logout" })).toBeNull();

    // Compact brand link to the admin home for narrow screens (rail is hidden there).
    const brandLink = within(banner).getByRole("link", { name: "AgriConnect Admin home" });
    expect(brandLink.getAttribute("href")).toBe("/admin");

    const main = screen.getByRole("main");
    expect(within(main).getByTestId("outlet-reports")).toBeTruthy();
    expect(container.querySelectorAll("main")).toHaveLength(1);
  });

  it("falls back to the default avatar image when the admin has no avatar_url", () => {
    const auth = adminAuth({
      user: { id: 4, name: "Nusrat Jahan", email: "nusrat@example.com", avatar_url: null, is_admin: true },
    });
    renderLayout({ auth });

    const banner = screen.getByRole("banner");
    expect(banner.querySelector("img").getAttribute("src")).toBe("/images/user-avatar.png");
  });

  it("account menu shows the admin's name and email plus Back to site and Logout items", async () => {
    renderLayout();
    const { menu } = await openAccountMenu();

    expect(screen.getByRole("button", { name: "Account menu" }).getAttribute("aria-expanded")).toBe("true");
    expect(within(menu).getByText("Nusrat Jahan")).toBeTruthy();
    expect(within(menu).getByText("nusrat@example.com")).toBeTruthy();
    const back = within(menu).getByRole("menuitem", { name: "Back to site" });
    expect(back.getAttribute("href")).toBe("/");
    expect(within(menu).getByRole("menuitem", { name: "Logout" })).toBeTruthy();
  });

  it("Back to site in the account menu navigates to the public home page", async () => {
    const { router } = renderLayout();
    const { menu } = await openAccountMenu();

    fireEvent.click(within(menu).getByRole("menuitem", { name: "Back to site" }));

    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
    expect(screen.getByTestId("home-page")).toBeTruthy();
  });

  it("Logout in the account menu calls useAuth().logout and returns to /", async () => {
    const { router, auth } = renderLayout();
    const { menu } = await openAccountMenu();

    fireEvent.click(within(menu).getByRole("menuitem", { name: "Logout" }));

    await waitFor(() => expect(auth.logout).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
    expect(screen.getByTestId("home-page")).toBeTruthy();
  });

  it("Escape closes the account menu and returns focus to the trigger", async () => {
    renderLayout();
    const { trigger, menu } = await openAccountMenu();

    fireEvent.keyDown(menu, { key: "Escape" });

    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(trigger));
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });

  it("renders the current outlet child on every admin path", () => {
    const routes = [
      ["/admin", "outlet-overview"],
      ["/admin/produce", "outlet-produce"],
      ["/admin/equipment", "outlet-equipment"],
      ["/admin/blog", "outlet-blog"],
      ["/admin/contact-reveals", "outlet-reveals"],
      ["/admin/activity", "outlet-activity"],
    ];

    for (const [entry, testId] of routes) {
      const view = renderLayout({ entry });
      expect(screen.getByTestId(testId), entry).toBeTruthy();
      view.unmount();
    }
  });
});

// FE-9.1.4 / UI16 + UI23: below lg the green rail collapses behind a menu button into a modal
// drawer; it closes on route change, Escape, backdrop and its close button.
describe("FE-9.1 AdminLayout mobile sidebar", () => {
  beforeEach(() => {
    mocks.useAuth.mockReset();
  });

  it("opens the deep-green drawer from the menu button with all links and closes with its close button", () => {
    renderLayout();
    const menuButton = screen.getByRole("button", { name: "Open admin menu" });
    expect(menuButton.getAttribute("aria-expanded")).toBe("false");
    expect(menuButton.getAttribute("aria-controls")).toBe("admin-mobile-menu");
    expect(document.getElementById("admin-mobile-menu")).toBeNull();

    fireEvent.click(menuButton);

    expect(menuButton.getAttribute("aria-expanded")).toBe("true");
    const panel = document.getElementById("admin-mobile-menu");
    expect(panel).toBeTruthy();
    expect(panel.className).toContain("bg-brand-800");
    expect(panel.className).toContain("dark:bg-surface");
    expect(panel.className).toContain("w-72");
    expect(document.activeElement).toBe(panel);
    expect(linkPairs(within(panel).getAllByRole("link"))).toEqual(NAV_LINKS);
    expect(within(panel).getByText("Admin console")).toBeTruthy();

    fireEvent.click(within(panel).getByRole("button", { name: "Close admin menu" }));

    expect(document.getElementById("admin-mobile-menu")).toBeNull();
    expect(menuButton.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(menuButton);
  });

  it("clicking a link in the drawer navigates and closes the drawer", async () => {
    const { router } = renderLayout();
    fireEvent.click(screen.getByRole("button", { name: "Open admin menu" }));
    const panel = document.getElementById("admin-mobile-menu");

    fireEvent.click(within(panel).getByRole("link", { name: "Produce" }));

    await waitFor(() => expect(router.state.location.pathname).toBe("/admin/produce"));
    expect(screen.getByTestId("outlet-produce")).toBeTruthy();
    await waitFor(() => expect(document.getElementById("admin-mobile-menu")).toBeNull());
    expect(screen.getByRole("button", { name: "Open admin menu" }).getAttribute("aria-expanded")).toBe(
      "false"
    );
  });

  it("closes the drawer on Escape and refocuses the menu button at once", () => {
    renderLayout();
    const menuButton = screen.getByRole("button", { name: "Open admin menu" });
    fireEvent.click(menuButton);
    expect(document.getElementById("admin-mobile-menu")).toBeTruthy();

    fireEvent.keyDown(document, { key: "Escape" });

    expect(document.getElementById("admin-mobile-menu")).toBeNull();
    expect(menuButton.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(menuButton);
  });

  it("closes the drawer when the route changes programmatically", async () => {
    const { router } = renderLayout();
    fireEvent.click(screen.getByRole("button", { name: "Open admin menu" }));
    expect(document.getElementById("admin-mobile-menu")).toBeTruthy();

    await act(async () => {
      await router.navigate("/admin/users/12");
    });

    await waitFor(() => expect(document.getElementById("admin-mobile-menu")).toBeNull());
    expect(screen.getByTestId("outlet-user-detail")).toBeTruthy();
  });

  it("closes the drawer when the backdrop is clicked and refocuses the menu button", () => {
    renderLayout();
    fireEvent.click(screen.getByRole("button", { name: "Open admin menu" }));

    fireEvent.click(screen.getByTestId("admin-mobile-backdrop"));

    expect(document.getElementById("admin-mobile-menu")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Open admin menu" }));
  });
});
