import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ThemeProvider from "@/context/ThemeProvider";
import { useTheme } from "@/context/themeContext";

function ThemeHarness() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button type="button" onClick={toggleTheme}>
      {theme}
    </button>
  );
}

function mockSystemTheme(initialDark) {
  let matches = initialDark;
  const listeners = new Set();
  const query = {
    media: "(prefers-color-scheme: dark)",
    get matches() {
      return matches;
    },
    addEventListener: vi.fn((type, handler) => {
      if (type === "change") listeners.add(handler);
    }),
    removeEventListener: vi.fn((type, handler) => {
      if (type === "change") listeners.delete(handler);
    }),
  };
  window.matchMedia = vi.fn(() => query);

  return {
    query,
    setDark(next) {
      matches = next;
      act(() => {
        for (const handler of [...listeners]) handler({ matches: next, media: query.media });
      });
    },
  };
}

const renderTheme = () =>
  render(
    <ThemeProvider>
      <ThemeHarness />
    </ThemeProvider>
  );

const currentTheme = () => screen.getByRole("button").textContent;
const hasDarkClass = () => document.documentElement.classList.contains("dark");

describe("ThemeProvider", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove("dark");
  });

  afterEach(() => {
    cleanup();
    document.documentElement.classList.remove("dark");
    delete window.matchMedia;
  });

  it("defaults to the system dark theme without saving a user choice", () => {
    mockSystemTheme(true);
    renderTheme();

    expect(currentTheme()).toBe("dark");
    expect(hasDarkClass()).toBe(true);
    expect(localStorage.getItem("theme")).toBeNull();
  });

  it("defaults to the system light theme without saving a user choice", () => {
    mockSystemTheme(false);
    renderTheme();

    expect(currentTheme()).toBe("light");
    expect(hasDarkClass()).toBe(false);
    expect(localStorage.getItem("theme")).toBeNull();
  });

  it("follows live device theme changes while no choice has been saved", () => {
    const media = mockSystemTheme(true);
    renderTheme();
    expect(currentTheme()).toBe("dark");

    media.setDark(false);
    expect(currentTheme()).toBe("light");
    expect(hasDarkClass()).toBe(false);

    media.setDark(true);
    expect(currentTheme()).toBe("dark");
    expect(hasDarkClass()).toBe(true);
    expect(localStorage.getItem("theme")).toBeNull();
  });

  it("uses a saved choice over the device theme and ignores later device changes", () => {
    localStorage.setItem("theme", "light");
    const media = mockSystemTheme(true);
    const lightView = renderTheme();
    expect(currentTheme()).toBe("light");
    expect(hasDarkClass()).toBe(false);

    media.setDark(false);
    media.setDark(true);
    expect(currentTheme()).toBe("light");
    lightView.unmount();

    localStorage.setItem("theme", "dark");
    mockSystemTheme(false);
    renderTheme();
    expect(currentTheme()).toBe("dark");
    expect(hasDarkClass()).toBe(true);
  });

  it("toggling saves the theme, updates <html>, and overrides the device setting", () => {
    const media = mockSystemTheme(true);
    renderTheme();
    expect(currentTheme()).toBe("dark");
    expect(hasDarkClass()).toBe(true);

    fireEvent.click(screen.getByRole("button"));
    expect(currentTheme()).toBe("light");
    expect(hasDarkClass()).toBe(false);
    expect(localStorage.getItem("theme")).toBe("light");

    // Once the user has chosen, device changes no longer flip the site.
    media.setDark(true);
    expect(currentTheme()).toBe("light");

    fireEvent.click(screen.getByRole("button"));
    expect(currentTheme()).toBe("dark");
    expect(hasDarkClass()).toBe(true);
    expect(localStorage.getItem("theme")).toBe("dark");
    media.setDark(false);
    expect(currentTheme()).toBe("dark");
  });

  it("ignores an invalid saved value and defaults back to the system theme", () => {
    localStorage.setItem("theme", "sepia");
    mockSystemTheme(true);
    renderTheme();

    expect(currentTheme()).toBe("dark");
    expect(hasDarkClass()).toBe(true);

    fireEvent.click(screen.getByRole("button"));
    expect(currentTheme()).toBe("light");
    expect(localStorage.getItem("theme")).toBe("light");
  });

  it("still follows the system theme when storage access is blocked", () => {
    const getItem = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("storage blocked");
    });
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("storage blocked");
    });
    mockSystemTheme(true);
    renderTheme();
    expect(currentTheme()).toBe("dark");
    expect(hasDarkClass()).toBe(true);

    fireEvent.click(screen.getByRole("button"));
    expect(currentTheme()).toBe("light");
    expect(hasDarkClass()).toBe(false);

    getItem.mockRestore();
    setItem.mockRestore();
  });
});
