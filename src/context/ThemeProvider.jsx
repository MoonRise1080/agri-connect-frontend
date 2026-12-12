import { useCallback, useEffect, useMemo, useState } from "react";
import { ThemeProvider as MuiThemeProvider, createTheme } from "@mui/material/styles";
import { ThemeContext } from "./themeContext";

// Same key and rules as the inline script in index.html (which avoids a light flash on load)
const STORAGE_KEY = "theme";
const darkQuery = () => window.matchMedia("(prefers-color-scheme: dark)");

function savedTheme() {
  const value = localStorage.getItem(STORAGE_KEY);
  return value === "light" || value === "dark" ? value : null;
}

/**
 * Light / dark mode. First visit follows the device setting; once the user
 * picks a theme it is remembered in this browser. Puts `dark` on <html>
 * (index.css swaps the colours) and keeps MUI components in step.
 */
export default function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(
    () => savedTheme() ?? (darkQuery().matches ? "dark" : "light")
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  // Follow device changes until the user has made their own choice
  useEffect(() => {
    const query = darkQuery();
    const handleChange = (event) => {
      if (!savedTheme()) setTheme(event.matches ? "dark" : "light");
    };
    query.addEventListener("change", handleChange);
    return () => query.removeEventListener("change", handleChange);
  }, []);

  const toggleTheme = useCallback(() => {
    const next = theme === "dark" ? "light" : "dark";
    localStorage.setItem(STORAGE_KEY, next);
    setTheme(next);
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
