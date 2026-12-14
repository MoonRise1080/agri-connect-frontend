import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Button from "@/components/Button";
import { useAuth } from "@/context/authContext";
import SignupDialog from "@/features/auth/components/SignupDialog";
import LoginPopover from "@/features/auth/components/LoginPopover";
import UnreadBadge from "@/features/messaging/components/UnreadBadge";
import { useTheme } from "@/context/themeContext";
import { useI18n } from "@/i18n/languageContext";
import { Sun, Moon } from "lucide-react";

// Ignore scroll movements smaller than this, so tiny trackpad jitters don't toggle the navbar
const SCROLL_THRESHOLD = 8;

/**
 * Hides the navbar while scrolling down and shows it again on scroll up.
 * It always shows near the top of the page, and stays put while `keepVisible` is true.
 */
function useHideOnScroll(keepVisible) {
  const [hidden, setHidden] = useState(false);
  const keepVisibleRef = useRef(keepVisible);

  useEffect(() => {
    keepVisibleRef.current = keepVisible;
  }, [keepVisible]);

  useEffect(() => {
    let lastY = window.scrollY;

    const handleScroll = () => {
      const y = window.scrollY;
      if (keepVisibleRef.current || y <= 0) {
        lastY = y;
        setHidden(false);
        return;
      }
      const delta = y - lastY;
      if (Math.abs(delta) < SCROLL_THRESHOLD) return;
      setHidden(delta > 0);
      lastY = y;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return hidden && !keepVisible;
}

// Links in the middle of the navbar; labels come from i18n/translations.js
const NAV_LINKS = [
  { to: "/", key: "nav.home" },
  { to: "/produce", key: "nav.produce" },
  { to: "/ai-consultation", key: "nav.consultation" },
  { to: "/blog", key: "nav.blog" },
  { to: "/equipment", key: "nav.equipment" },
  { to: "/cart", key: "nav.cart" },
];

/** EN / বাংলা switch, next to the logo */
function LanguageToggle() {
  const { lang, toggleLang, t } = useI18n();
  const option = (code, label) => (
    <span
      className={`rounded-full px-2 py-0.5 transition-colors ${
        lang === code ? "bg-green-600 text-white" : "text-gray-600"
      }`}
    >
      {label}
    </span>
  );

  return (
    <button
      type="button"
      onClick={toggleLang}
      aria-label={`${t("nav.language")}: ${lang === "en" ? "English" : "বাংলা"}`}
      title={lang === "en" ? "বাংলায় দেখুন" : "View in English"}
      className="ml-3 flex items-center gap-0.5 rounded-full border border-gray-300 bg-surface p-0.5 text-xs font-semibold hover:border-green-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500"
    >
      {option("en", "EN")}
      {option("bn", "বাংলা")}
    </button>
  );
}

/** Sun / moon button: switches between light and dark mode */
function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const { t } = useI18n();
  const isDark = theme === "dark";
  const label = isDark ? t("nav.toLight") : t("nav.toDark");

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className="rounded-full p-2 text-gray-600 hover:bg-gray-100 hover:text-green-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500"
    >
      {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
  );
}

export default function Navbar() {
  const navigate = useNavigate();
  const { isAuthenticated: isLoggedIn, user, logout } = useAuth();
  const { t } = useI18n();
  const [loginOpen, setLoginOpen] = useState(false);
  // While the login box is open, neither it nor the navbar hides
  const hidden = useHideOnScroll(loginOpen);

  // Always ends the session locally, even if the server call fails
  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <nav
      className={`sticky top-0 z-40 w-full bg-surface border-b border-gray-200 px-4 py-3 rounded-xl transition-transform duration-500 ease-out motion-reduce:transition-none ${
        hidden ? "-translate-y-full" : "translate-y-0"
      }`}
    >
      <div className="mx-auto flex items-center justify-between">
        {/* Logo, name and language switch */}
        <div className="flex items-center">
          <Link to="/" className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-green-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">🌾</span>
            </div>
            <span className="text-xl font-semibold text-gray-900">
              AgriConnect
            </span>
          </Link>
          <LanguageToggle />
        </div>

        {/* Navigation Links */}
        <div className="hidden md:flex items-center space-x-8 ml-8">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="text-gray-700 hover:text-green-600 font-medium"
            >
              {t(link.key)}
            </Link>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center space-x-4">
          <ThemeToggle />
          {!isLoggedIn ? (
            <>
              <LoginPopover
                open={loginOpen}
                onOpenChange={setLoginOpen}
                label={t("nav.login")}
              />
              <SignupDialog>
                <Button variant="default" type="button">
                  {t("nav.join")}
                </Button>
              </SignupDialog>
            </>
          ) : (
            <>
              <UnreadBadge />
              <Link to="/profile">
                <img
                  src={user?.avatar_url || "/images/user-avatar.png"}
                  alt={t("nav.profile")}
                  className="h-10 w-10 rounded-full border-2 border-green-600 hover:opacity-80 transition"
                />
              </Link>
              <Button variant="default" onClick={handleLogout}>
                {t("nav.logout")}
              </Button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
