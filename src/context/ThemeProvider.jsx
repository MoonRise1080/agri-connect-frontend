import { useCallback, useEffect, useMemo, useState } from "react";
import { ThemeProvider as MuiThemeProvider, createTheme } from "@mui/material/styles";
import { ThemeContext } from "./themeContext";

// Same key and rules as the inline script in index.html (which avoids a light flash on load).
// `theme` is only written after the user flips the toggle; until then the system setting wins.
const STORAGE_KEY = "theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";

function darkQuery() {
  return typeof window.matchMedia === "function" ? window.matchMedia(DARK_QUERY) : null;
}

function savedTheme() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    // Storage can be blocked (privacy modes); fall back to the system setting.
    return null;
  }
}

function systemTheme() {
  return darkQuery()?.matches ? "dark" : "light";
}

/**
 * Light / dark mode. With no saved choice the theme follows the device setting (and keeps
 * following it live); once the user flips the toggle the choice is remembered in this browser.
 * `theme` is the resolved mode; `toggleTheme` is the only writer of the `theme` storage key.
 * Puts `dark` on <html> (index.css swaps the colours) and keeps MUI components in step.
 */
export default function ThemeProvider({ children }) {
  const [saved, setSaved] = useState(savedTheme);
  const [system, setSystem] = useState(systemTheme);
  const theme = saved ?? system;

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  // Keep the resolved theme in step with device changes until the user saves a choice.
  useEffect(() => {
    const query = darkQuery();
    if (!query?.addEventListener) return undefined;
    const handleChange = (event) => {
      setSystem(event.matches ? "dark" : "light");
    };
    query.addEventListener("change", handleChange);
    return () => query.removeEventListener("change", handleChange);
  }, []);

  const toggleTheme = useCallback(() => {
    const next = theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // If storage is unavailable, still switch for this visit.
    }
    setSaved(next);
  }, [theme]);

  // MUI (produce/equipment cards, chips) has its own theme
  const muiTheme = useMemo(
    () =>
      createTheme({
        palette: {
          mode: theme,
          primary: { main: "#16a34a" },
          background:
            theme === "dark"
              ? { default: "#0b1220", paper: "#131c2b" }
              : { default: "#ffffff", paper: "#ffffff" },
        },
      }),
    [theme]
  );

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);

  return (
    <ThemeContext.Provider value={value}>
      <MuiThemeProvider theme={muiTheme}>{children}</MuiThemeProvider>
    </ThemeContext.Provider>
  );
}
