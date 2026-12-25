import { act, fireEvent, render, screen, waitFor, waitForElementToBeRemoved, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import LanguageProvider from "@/i18n/LanguageProvider";
import { ThemeContext } from "@/context/themeContext";
import Navbar from "@/components/layout/Navbar";

// FE-7.7 (plan §3.7 / UI3, UI4, UI6): responsive Navbar + mobile menu.
const mocks = vi.hoisted(() => ({ useAuth: vi.fn() }));

vi.mock("@/context/authContext", () => ({ useAuth: mocks.useAuth }));
vi.mock("@/features/auth/components/LoginPopover", () => ({
  default: ({ open, onOpenChange, label, className, boxId = "login-popover" }) => (
    <button
      type="button"
      data-testid={`login-${boxId}`}
      data-open={String(Boolean(open))}
      className={className}
      aria-haspopup="dialog"
      aria-expanded={Boolean(open)}
      onClick={() => onOpenChange(!open)}
    >
      {label}
    </button>
  ),
}));
vi.mock("@/features/auth/components/SignupDialog", () => ({
  default: ({ children }) => <span data-testid="signup-dialog">{children}</span>,
}));
vi.mock("@/features/messaging/components/UnreadBadge", () => ({
  default: () => <span data-testid="unread-badge">Messages</span>,
}));

// jsdom has no matchMedia: one stub for the whole file (framer-motion caches its
// prefers-reduced-motion listener once, so listeners must survive between tests).
const media = { reducedMotion: false, desktop: false, listeners: new Map(), mqls: new Map() };

window.matchMedia = vi.fn((query) => {
  if (!media.listeners.has(query)) media.listeners.set(query, new Set());
  const mql = {
    media: query,
    get matches() {
      if (query.includes("prefers-reduced-motion")) return media.reducedMotion;
      if (query.includes("min-width: 1280px")) return media.desktop;
      return false;
    },
    addEventListener: (type, listener) => {
      if (type === "change") media.listeners.get(query).add(listener);
    },
    removeEventListener: (type, listener) => {
      if (type === "change") media.listeners.get(query).delete(listener);
    },
    addListener: (listener) => media.listeners.get(query).add(listener),
    removeListener: (listener) => media.listeners.get(query).delete(listener),
    dispatchEvent: () => true,
  };
  media.mqls.set(query, mql);
  return mql;
});

function emitMediaChange(query, matches) {
  for (const listener of [...(media.listeners.get(query) ?? [])]) {
    listener({ matches, media: query, currentTarget: media.mqls.get(query), target: media.mqls.get(query) });
  }
}

function setReducedMotion(value) {
  media.reducedMotion = value;
  emitMediaChange("(prefers-reduced-motion)", value);
}

const guest = { isAuthenticated: false, user: null, logout: vi.fn() };
const loggedIn = (overrides = {}) => ({
  isAuthenticated: true,
  user: { id: 1, name: "Rahim", avatar_url: null },
  logout: vi.fn().mockResolvedValue(undefined),
  ...overrides,
});

function renderNavbar({ auth = guest, initialEntry = "/" } = {}) {
  mocks.useAuth.mockReturnValue(auth);
  const router = createMemoryRouter([{ path: "*", element: <Navbar /> }], { initialEntries: [initialEntry] });
  const utils = render(
    <LanguageProvider>
      <ThemeContext.Provider value={{ theme: "light", toggleTheme: vi.fn() }}>
        <RouterProvider router={router} />
      </ThemeContext.Provider>
    </LanguageProvider>
  );
  return { ...utils, router };
}

async function openMenu() {
  fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
  const button = await screen.findByRole("button", { name: "Close menu" });
  const panel = document.getElementById("mobile-nav-menu");
  expect(panel).toBeTruthy();
  return { button, panel };
}

const menuPanel = () => document.getElementById("mobile-nav-menu");

beforeEach(() => {
  media.desktop = false;
  media.reducedMotion = false;
});

describe("FE-7.7 Navbar navigation and responsive layout", () => {
  it("marks the active link with aria-current on /produce and /produce/12, not on /", () => {
    const first = renderNavbar({ initialEntry: "/produce" });
    const produceLink = screen.getByRole("link", { name: "Produce Market" });
    expect(produceLink.getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "Home" }).getAttribute("aria-current")).toBeNull();
    // The full link row only shows from xl up.
    const row = produceLink.parentElement;
    expect(row.className).toContain("hidden xl:flex");
    expect(row.className).toContain("items-center gap-0.5");
    first.unmount();

    const second = renderNavbar({ initialEntry: "/produce/12" });
    expect(screen.getByRole("link", { name: "Produce Market" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "Home" }).getAttribute("aria-current")).toBeNull();
    second.unmount();

    renderNavbar({ initialEntry: "/" });
    expect(screen.getByRole("link", { name: "Home" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "Produce Market" }).getAttribute("aria-current")).toBeNull();
  });

  it("shows the language switch beside the logo only from xl up", () => {
    renderNavbar();
    const desktopToggle = screen.getByRole("button", { name: "Language: English" });
    expect(desktopToggle.parentElement.className).toContain("hidden xl:flex");
    expect(desktopToggle.textContent).toContain("EN");
    expect(desktopToggle.textContent).toContain("বাংলা");
  });

  it("menu button toggles aria-expanded/aria-controls and mounts the panel with the planned classes", async () => {
    renderNavbar();
    const openButton = screen.getByRole("button", { name: "Open menu" });
    expect(openButton.getAttribute("aria-expanded")).toBe("false");
    expect(openButton.getAttribute("aria-controls")).toBe("mobile-nav-menu");
    for (const cls of ["xl:hidden", "inline-flex", "h-10", "w-10", "items-center", "justify-center", "rounded-xl"]) {
      expect(openButton.className, cls).toContain(cls);
    }
    expect(openButton.querySelector(".lucide-menu")).toBeTruthy();
    expect(menuPanel()).toBeNull();

    fireEvent.click(openButton);
    const closeButton = await screen.findByRole("button", { name: "Close menu" });
    expect(closeButton.getAttribute("aria-expanded")).toBe("true");
    expect(closeButton.querySelector(".lucide-x")).toBeTruthy();

    const panel = menuPanel();
    expect(panel).toBeTruthy();
    for (const cls of [
      "absolute",
      "inset-x-0",
      "top-full",
      "z-40",
      "max-h-[calc(100dvh-4rem)]",
      "overflow-y-auto",
      "border-b",
      "border-gray-300",
      "bg-surface",
      "px-4",
      "pb-6",
      "pt-2",
      "shadow-card-hover",
      "sm:px-6",
      "xl:hidden",
    ]) {
      expect(panel.className, cls).toContain(cls);
    }

    fireEvent.click(closeButton);
    expect(screen.getByRole("button", { name: "Open menu" }).getAttribute("aria-expanded")).toBe("false");
    await waitForElementToBeRemoved(() => menuPanel());
  });
});

describe("FE-7.7 mobile menu content and closing rules", () => {
  it("guest panel: language row, stacked links, full-width Log In / Join; Join closes the menu", async () => {
    renderNavbar();
    const { panel } = await openMenu();

    expect(within(panel).getByText("Language")).toBeTruthy();
    expect(within(panel).getByRole("button", { name: "Language: English" })).toBeTruthy();
    for (const name of ["Home", "Produce Market", "AI Consultation", "Agri-Blog", "Equipment", "Produce Cart"]) {
      expect(within(panel).getByRole("link", { name })).toBeTruthy();
    }

    // The menu's Log In is a plain full-width button opening the shared popover; there is no
    // second LoginPopover instance.
    const mobileLogin = within(panel).getByRole("button", { name: "Log In" });
    expect(mobileLogin.className).toContain("w-full");
    expect(within(panel).queryByTestId("login-mobile-login-popover")).toBeNull();
    const join = within(panel).getByRole("button", { name: "Join AgriConnect" });
    expect(join.className).toContain("w-full");
    expect(within(panel).queryByTestId("login-login-popover")).toBeNull();

    // One shared LoginPopover for guests: its trigger only shows from xl up, and it sits
    // outside the hidden xl cluster so its box stays visible when opened from the menu.
    const desktopLogin = screen.getByTestId("login-login-popover");
    expect(desktopLogin.textContent).toBe("Log In");
    expect(desktopLogin.className).toContain("hidden");
    expect(desktopLogin.className).toContain("xl:inline-flex");
    expect(desktopLogin.parentElement.className).not.toContain("hidden");

    // The top-bar Join sits in the desktop-only (xl) cluster.
    const joins = screen.getAllByRole("button", { name: "Join AgriConnect" });
    expect(joins).toHaveLength(2);
    const desktopJoin = joins.find((button) => button !== join);
    expect(desktopJoin.closest(".hidden").className).toContain("hidden xl:flex");
    expect(desktopJoin.closest(".hidden").className).toContain("items-center gap-2");

    fireEvent.click(join);
    expect(screen.getByRole("button", { name: "Open menu" }).getAttribute("aria-expanded")).toBe("false");
    await waitForElementToBeRemoved(() => menuPanel());
  });

  it("logged-in bar: UnreadBadge outside the xl cluster; avatar + Logout in the cluster; panel has Profile + Logout", async () => {
    renderNavbar({ auth: loggedIn() });

    const badge = screen.getByTestId("unread-badge");
    expect(badge.closest(".hidden")).toBeNull();
    expect(screen.queryByTestId("login-login-popover")).toBeNull();
    expect(screen.queryByRole("button", { name: "Join AgriConnect" })).toBeNull();

    const cluster = screen.getByRole("button", { name: "Logout" }).parentElement;
    expect(cluster.className).toContain("hidden xl:flex");
    expect(within(cluster).getByRole("link", { name: "Profile" })).toBeTruthy();
    expect(within(cluster).getByRole("button", { name: "Logout" })).toBeTruthy();

    const { panel } = await openMenu();
    const profileLink = within(panel).getByRole("link", { name: "Profile" });
    expect(profileLink.querySelector("img")).toBeTruthy();
    expect(within(panel).getByRole("button", { name: "Logout" })).toBeTruthy();
    expect(within(panel).queryByTestId("login-mobile-login-popover")).toBeNull();
    expect(within(panel).queryByRole("button", { name: "Join AgriConnect" })).toBeNull();
  });

  it("Logout calls logout, returns to / and closes the panel", async () => {
    const auth = loggedIn();
    const { router } = renderNavbar({ auth, initialEntry: "/produce" });
    const { panel } = await openMenu();

    fireEvent.click(within(panel).getByRole("button", { name: "Logout" }));

    await waitFor(() => expect(auth.logout).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
    expect(screen.getByRole("button", { name: "Open menu" }).getAttribute("aria-expanded")).toBe("false");
    await waitForElementToBeRemoved(() => menuPanel());
  });

  it("Escape closes the menu, refocuses the menu button at once, then removes the panel", async () => {
    renderNavbar();
    const { button } = await openMenu();

    fireEvent.keyDown(document, { key: "Escape" });

    expect(document.activeElement).toBe(button);
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(button.getAttribute("aria-label")).toBe("Open menu");
    await waitForElementToBeRemoved(() => menuPanel());
  });

  it("closes the menu when the route changes", async () => {
    const { router } = renderNavbar();
    await openMenu();

    await act(async () => {
      await router.navigate("/produce");
    });

    expect(screen.getByRole("button", { name: "Open menu" }).getAttribute("aria-expanded")).toBe("false");
    await waitForElementToBeRemoved(() => menuPanel());
  });

  it("clicking a stacked link navigates and closes the menu", async () => {
    const { router } = renderNavbar();
    const { panel } = await openMenu();

    fireEvent.click(within(panel).getByRole("link", { name: "Equipment" }));

    await waitFor(() => expect(router.state.location.pathname).toBe("/equipment"));
    await waitForElementToBeRemoved(() => menuPanel());
  });

  it("outside pointerdown closes the menu, a pointerdown inside the panel does not", async () => {
    renderNavbar();
    const { panel } = await openMenu();

    fireEvent.pointerDown(panel);
    expect(menuPanel()).toBeTruthy();

    fireEvent.pointerDown(document.body);
    expect(screen.getByRole("button", { name: "Open menu" }).getAttribute("aria-expanded")).toBe("false");
    await waitForElementToBeRemoved(() => menuPanel());
  });

  it("closes the menu when the viewport crosses to >=1280px (matchMedia change or resize)", async () => {
    renderNavbar();
    await openMenu();

    act(() => {
      media.desktop = true;
      emitMediaChange("(min-width: 1280px)", true);
    });
    expect(screen.getByRole("button", { name: "Open menu" }).getAttribute("aria-expanded")).toBe("false");
    await waitForElementToBeRemoved(() => menuPanel());

    await openMenu();
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(screen.getByRole("button", { name: "Open menu" }).getAttribute("aria-expanded")).toBe("false");
    await waitForElementToBeRemoved(() => menuPanel());
  });

  it("opening the login box from the menu closes the menu", async () => {
    renderNavbar();
    const { panel } = await openMenu();

    fireEvent.click(within(panel).getByRole("button", { name: "Log In" }));

    expect(screen.getByTestId("login-login-popover").dataset.open).toBe("true");
    expect(screen.getByRole("button", { name: "Open menu" }).getAttribute("aria-expanded")).toBe("false");
    await waitForElementToBeRemoved(() => menuPanel());
  });

  it("opening the menu closes an open login box", async () => {
    renderNavbar();
    const login = screen.getByTestId("login-login-popover");
    fireEvent.click(login);
    expect(login.dataset.open).toBe("true");

    await openMenu();
    expect(login.dataset.open).toBe("false");
  });

  it("still opens and closes the panel with prefers-reduced-motion", async () => {
    setReducedMotion(true);
    try {
      renderNavbar();
      const { panel } = await openMenu();
      // Reduced motion: no slide/fade start state, it is shown at rest at once.
      expect(panel.style.transform ?? "").not.toContain("translateY(-8px)");
      expect(panel.style.opacity).toBe("1");

      fireEvent.click(screen.getByRole("button", { name: "Close menu" }));
      expect(screen.getByRole("button", { name: "Open menu" }).getAttribute("aria-expanded")).toBe("false");
      await waitForElementToBeRemoved(() => menuPanel());
    } finally {
      setReducedMotion(false);
    }
  });
});

describe("FE-7.8 Navbar final visual polish", () => {
  it("uses the final shell and brand classes (full-width bar, h-16 inner, display wordmark, current mark)", () => {
    const { container } = renderNavbar();
    const nav = container.querySelector("nav");
    for (const cls of [
      "sticky",
      "top-0",
      "z-40",
      "w-full",
      "border-b",
      "border-gray-300",
      "bg-surface",
      "shadow-sm",
      "transition-transform",
      "duration-500",
      "ease-out",
      "motion-reduce:transition-none",
      "translate-y-0",
    ]) {
      expect(nav.className, cls).toContain(cls);
    }
    // rounded-xl px-4 py-3 were dropped from the shell
    for (const gone of ["rounded-xl", "px-4", "py-3"]) {
      expect(nav.classList.contains(gone), gone).toBe(false);
    }

    const inner = nav.firstElementChild;
    expect(inner.className).toBe("mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 font-prose sm:px-6 lg:px-8");

    const brand = screen.getByRole("link", { name: /AgriConnect/ });
    for (const cls of [
      "flex",
      "shrink-0",
      "items-center",
      "gap-2.5",
      "rounded-xl",
      "focus-visible:outline-none",
      "focus-visible:ring-2",
      "focus-visible:ring-green-600/60",
      "focus-visible:ring-offset-2",
      "focus-visible:ring-offset-surface",
    ]) {
      expect(brand.className, cls).toContain(cls);
    }
    const square = brand.firstElementChild;
    for (const cls of ["flex", "h-9", "w-9", "items-center", "justify-center", "rounded-xl", "bg-green-600"]) {
      expect(square.className, cls).toContain(cls);
    }
    expect(square.textContent).toContain("🌾");
    expect(brand.querySelector("svg")).toBeNull();
    const wordmark = brand.lastElementChild;
    expect(wordmark.textContent).toBe("AgriConnect");
    for (const cls of ["font-display", "text-[21px]", "font-bold", "leading-none", "tracking-[-0.02em]", "text-gray-900"]) {
      expect(wordmark.className, cls).toContain(cls);
    }
  });

  it("uses the final pill link classes and the final ThemeToggle / LanguageToggle classes", () => {
    renderNavbar({ initialEntry: "/produce" });
    const active = screen.getByRole("link", { name: "Produce Market" });
    for (const cls of [
      "rounded-full",
      "px-3.5",
      "py-2",
      "text-sm",
      "font-medium",
      "transition-colors",
      "focus-visible:outline-none",
      "focus-visible:ring-2",
      "focus-visible:ring-green-600/50",
    ]) {
      expect(active.className, cls).toContain(cls);
    }
    expect(active.className).toContain("bg-green-50 font-semibold text-green-800");
    expect(active.className).not.toContain("rounded-lg");

    const inactive = screen.getByRole("link", { name: "Home" });
    expect(inactive.className).toContain("text-gray-700 hover:bg-gray-50 hover:text-green-700");
    expect(inactive.className).not.toContain("bg-green-50");

    const theme = screen.getByRole("button", { name: "Switch to dark mode" });
    expect(theme.className).toBe(
      "inline-flex h-9 w-9 items-center justify-center rounded-full text-gray-600 hover:bg-green-50 hover:text-green-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600/60"
    );

    const lang = screen.getByRole("button", { name: "Language: English" });
    for (const cls of ["rounded-full", "border", "border-gray-200", "bg-gray-100", "p-0.5", "text-xs", "font-semibold"]) {
      expect(lang.className, cls).toContain(cls);
    }
    const options = [...lang.children];
    expect(options).toHaveLength(2);
    expect(options[0].className).toContain("rounded-full px-2 py-0.5");
    expect(options[0].className).toContain("bg-green-600 text-white");
    expect(options[1].className).toContain("rounded-full px-2 py-0.5");
    expect(options[1].className).toContain("text-gray-600 hover:text-green-700");
  });

  it("uses the final guest auth classes (desktop Log In outlined, Join solid)", () => {
    renderNavbar();

    const login = screen.getByTestId("login-login-popover");
    for (const cls of [
      "hidden",
      "xl:inline-flex",
      "h-10",
      "items-center",
      "justify-center",
      "rounded-xl",
      "bg-surface",
      "px-4",
      "text-sm",
      "font-semibold",
      "text-green-700",
      "ring-1",
      "ring-inset",
      "ring-green-600",
      "transition-colors",
      "hover:bg-green-50",
      "focus-visible:outline-none",
      "focus-visible:ring-2",
      "focus-visible:ring-green-600",
      "focus-visible:ring-offset-2",
    ]) {
      expect(login.className, cls).toContain(cls);
    }
    expect(login.classList.contains("ring-2")).toBe(false);

    const join = screen.getByRole("button", { name: "Join AgriConnect" });
    for (const cls of [
      "h-10",
      "rounded-xl",
      "bg-green-600",
      "px-4",
      "text-sm",
      "font-semibold",
      "text-white",
      "shadow-sm",
      "hover:bg-brand-700",
    ]) {
      expect(join.className, cls).toContain(cls);
    }
    expect(join.className).not.toContain("rounded-md");
  });

  it("uses the final logged-in desktop avatar link and Logout classes", () => {
    renderNavbar({ auth: loggedIn() });

    const avatar = screen.getByRole("link", { name: "Profile" });
    expect(avatar.className).toContain("hidden");
    expect(avatar.className).toContain("xl:block");
    const img = avatar.querySelector("img");
    for (const cls of [
      "h-9",
      "w-9",
      "rounded-full",
      "object-cover",
      "ring-2",
      "ring-green-600/60",
      "ring-offset-2",
      "ring-offset-surface",
      "hover:ring-green-600",
    ]) {
      expect(img.className, cls).toContain(cls);
    }

    const logout = screen.getByRole("button", { name: "Logout" });
    for (const cls of [
      "hidden",
      "xl:inline-flex",
      "h-10",
      "items-center",
      "rounded-xl",
      "px-3.5",
      "text-sm",
      "font-semibold",
      "text-gray-700",
      "ring-1",
      "ring-inset",
      "ring-gray-300",
      "hover:bg-gray-50",
      "hover:text-green-700",
    ]) {
      expect(logout.className, cls).toContain(cls);
    }
    expect(logout.classList.contains("bg-green-600")).toBe(false);
  });

  it("uses the final guest mobile panel classes (language row, stacked links, hairline, h-11 auth)", async () => {
    renderNavbar();
    const { panel } = await openMenu();

    const languageRow = within(panel).getByText("Language").parentElement;
    expect(languageRow.className).toContain("border-b");
    expect(languageRow.className).toContain("border-gray-100");
    expect(languageRow.className).toContain("py-3");

    const active = within(panel).getByRole("link", { name: "Home" });
    for (const cls of ["block", "rounded-xl", "px-3", "py-2.5", "text-base", "font-medium"]) {
      expect(active.className, cls).toContain(cls);
    }
    expect(active.className).toContain("bg-green-50 font-semibold text-green-800");
    expect(active.className).not.toContain("rounded-lg");

    const inactive = within(panel).getByRole("link", { name: "Produce Market" });
    expect(inactive.className).toContain("text-gray-700 hover:bg-gray-50 hover:text-green-700");

    const login = within(panel).getByRole("button", { name: "Log In" });
    for (const cls of ["h-11", "w-full", "rounded-xl", "bg-surface", "text-green-700", "ring-1", "ring-inset", "ring-green-600"]) {
      expect(login.className, cls).toContain(cls);
    }
    const join = within(panel).getByRole("button", { name: "Join AgriConnect" });
    for (const cls of ["h-11", "w-full", "rounded-xl", "bg-green-600", "text-white", "shadow-sm", "hover:bg-brand-700"]) {
      expect(join.className, cls).toContain(cls);
    }
    const hairline = join.closest(".border-t");
    expect(hairline.className).toContain("border-gray-100");
  });

  it("uses the final logged-in panel Profile row and quiet outlined full-width Logout", async () => {
    renderNavbar({ auth: loggedIn() });
    const { panel } = await openMenu();

    const profile = within(panel).getByRole("link", { name: "Profile" });
    expect(profile.className).toContain("rounded-xl");
    const img = profile.querySelector("img");
    for (const cls of ["h-9", "w-9", "rounded-full", "object-cover"]) {
      expect(img.className, cls).toContain(cls);
    }

    const logout = within(panel).getByRole("button", { name: "Logout" });
    for (const cls of [
      "inline-flex",
      "h-11",
      "w-full",
      "items-center",
      "justify-center",
      "rounded-xl",
      "text-gray-700",
      "ring-1",
      "ring-inset",
      "ring-gray-300",
      "hover:bg-gray-50",
      "hover:text-green-700",
    ]) {
      expect(logout.className, cls).toContain(cls);
    }
    expect(logout.classList.contains("bg-green-600")).toBe(false);
  });
});
