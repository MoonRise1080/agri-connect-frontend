import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "framer-motion";
import { Menu, Moon, Sun, X } from "lucide-react";
import Button from "@/components/Button";
import { useAuth } from "@/context/authContext";
import SignupDialog from "@/features/auth/components/SignupDialog";
import LoginPopover from "@/features/auth/components/LoginPopover";
import UnreadBadge from "@/features/messaging/components/UnreadBadge";
import { useTheme } from "@/context/themeContext";
import { useI18n } from "@/i18n/languageContext";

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

// Final link classes (FE-7.8, UI3): pill tabs on desktop, stacked rows in the mobile panel
const DESKTOP_LINK_BASE =
  "rounded-full px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600/50";
const MOBILE_LINK_BASE =
  "block rounded-xl px-3 py-2.5 text-base font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600/50";

function navLinkClass(base) {
  return ({ isActive }) =>
    `${base} ${isActive ? "bg-green-50 font-semibold text-green-800" : "text-gray-700 hover:bg-gray-50 hover:text-green-700"}`;
}

// Final auth button classes (FE-7.8, UI4): softened Log In (outlined green) / Join (solid green)
// and a quiet neutral outlined Logout. Button replaces its own classes when given a className.
const AUTH_OUTLINE =
  "bg-surface text-green-700 ring-1 ring-inset ring-green-600 transition-colors hover:bg-green-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600 focus-visible:ring-offset-2";
const AUTH_SOLID =
  "bg-green-600 text-white shadow-sm transition-colors hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600 focus-visible:ring-offset-2";
const AUTH_LOGOUT =
  "text-gray-700 ring-1 ring-inset ring-gray-300 transition-colors hover:bg-gray-50 hover:text-green-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600 focus-visible:ring-offset-2";

// One shared guest LoginPopover: its trigger only shows from xl up, and it sits outside any
// hidden ancestor so its box also opens from the mobile menu below xl (owner decision, FE-7.7).
const DESKTOP_LOGIN_CLASS = `hidden xl:inline-flex h-10 items-center justify-center rounded-xl px-4 text-sm font-semibold ${AUTH_OUTLINE}`;
const DESKTOP_JOIN_CLASS = `inline-flex h-10 items-center justify-center rounded-xl px-4 text-sm font-semibold ${AUTH_SOLID}`;
const DESKTOP_LOGOUT_CLASS = `hidden xl:inline-flex h-10 items-center rounded-xl px-3.5 text-sm font-semibold ${AUTH_LOGOUT}`;
const MENU_LOGIN_CLASS = `inline-flex h-11 w-full items-center justify-center rounded-xl px-4 text-sm font-semibold ${AUTH_OUTLINE}`;
const MENU_JOIN_CLASS = `inline-flex h-11 w-full items-center justify-center rounded-xl px-4 text-sm font-semibold ${AUTH_SOLID}`;
const MENU_LOGOUT_CLASS = `inline-flex h-11 w-full items-center justify-center rounded-xl px-3.5 text-sm font-semibold ${AUTH_LOGOUT}`;

/**
 * EN / বাংলা switch. `className` goes on the wrapper, so the desktop instance can sit beside
 * the logo only from xl up (`hidden xl:flex`) while the mobile menu shows it too.
 */
function LanguageToggle({ className }) {
  const { lang, toggleLang, t } = useI18n();
  const option = (code, label) => (
    <span
      className={`rounded-full px-2 py-0.5 ${
        lang === code ? "bg-green-600 text-white" : "text-gray-600 hover:text-green-700"
      }`}
    >
      {label}
    </span>
  );

  return (
    <span className={className}>
      <button
        type="button"
        onClick={toggleLang}
        aria-label={`${t("nav.language")}: ${lang === "en" ? "English" : "বাংলা"}`}
        title={lang === "en" ? "বাংলায় দেখুন" : "View in English"}
        className="flex items-center gap-0.5 rounded-full border border-gray-200 bg-gray-100 p-0.5 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600/60"
      >
        {option("en", "EN")}
        {option("bn", "বাংলা")}
      </button>
    </span>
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
      className="inline-flex h-9 w-9 items-center justify-center rounded-full text-gray-600 hover:bg-green-50 hover:text-green-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600/60"
    >
      {isDark ? <Sun className="h-5 w-5" aria-hidden="true" /> : <Moon className="h-5 w-5" aria-hidden="true" />}
    </button>
  );
}

/**
 * Shared Navbar (FE-7.7 responsive behaviour + mobile menu, FE-7.8 final visual polish; plan
 * §3.7 / UI3, UI4, UI6). Full-width surface bar (h-16 max-w-7xl inner, font-prose) with the
 * display-font wordmark and the current 🌾 mark; full pill links and the auth controls show
 * from xl (≥1280px) up, below that a menu button opens the mobile panel (language row,
 * stacked links, auth block) with AnimatePresence motion: open fade + 8px slide (~180 ms),
 * exit opacity only (~120 ms); under prefers-reduced-motion it skips the fade/slide.
 *
 * The panel closes on route change, Escape (focus returns to the menu button at once),
 * outside pointerdown, crossing to ≥1280px, opening the login box and Signup/Logout; it
 * pauses hide-on-scroll while open. Opening the menu closes an open login box.
 *
 * Guest login (owner decision, FE-7.7): one shared LoginPopover sits in the top bar with its
 * trigger hidden below xl; the mobile menu's Log In button closes the menu and opens the same
 * box, which stays visible because no hidden ancestor wraps it.
 */
export default function Navbar() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { isAuthenticated: isLoggedIn, user, logout } = useAuth();
  const { t } = useI18n();
  const reduceMotion = useReducedMotion();
  const [loginOpen, setLoginOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const navRef = useRef(null);
  const menuButtonRef = useRef(null);

  // While the login box or the mobile menu is open, neither hides on scroll
  const hidden = useHideOnScroll(loginOpen || menuOpen);

  const closeMenu = () => setMenuOpen(false);

  // Opening the login box (from the top bar or from the menu) closes the menu
  const handleLoginOpenChange = (next) => {
    setLoginOpen(next);
    if (next) setMenuOpen(false);
  };

  // Opening the mobile menu closes an open login box
  const toggleMenu = () => {
    if (!menuOpen) setLoginOpen(false);
    setMenuOpen(!menuOpen);
  };

  // Always ends the session locally, even if the server call fails
  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate("/");
  };

  // Close the menu on navigation
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // Escape closes the menu and refocuses the menu button at once (before the exit ends)
  useEffect(() => {
    if (!menuOpen) return;
    const handleKeyDown = (event) => {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      menuButtonRef.current?.focus();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  // A pointerdown outside the navbar closes the menu
  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (event) => {
      if (!navRef.current?.contains(event.target)) setMenuOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [menuOpen]);

  // Crossing to the desktop layout (≥1280px) closes the menu
  useEffect(() => {
    if (!menuOpen) return;
    const mediaQuery = window.matchMedia("(min-width: 1280px)");
    const handleChange = (event) => {
      if (event.matches) setMenuOpen(false);
    };
    const handleResize = () => {
      if (window.matchMedia("(min-width: 1280px)").matches) setMenuOpen(false);
    };
    mediaQuery.addEventListener("change", handleChange);
    window.addEventListener("resize", handleResize);
    return () => {
      mediaQuery.removeEventListener("change", handleChange);
      window.removeEventListener("resize", handleResize);
    };
  }, [menuOpen]);

  const avatarSrc = user?.avatar_url || "/images/user-avatar.png";

  return (
    <MotionConfig reducedMotion="user">
      <nav
        ref={navRef}
        className={`sticky top-0 z-40 w-full border-b border-gray-300 bg-surface shadow-sm transition-transform duration-500 ease-out motion-reduce:transition-none ${
          hidden ? "-translate-y-full" : "translate-y-0"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 font-prose sm:px-6 lg:px-8">
          {/* Brand: current 🌾 mark + display wordmark; language switch beside it from xl up */}
          <div className="flex items-center">
            <Link
              to="/"
              className="flex shrink-0 items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600/60 focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-green-600">
                <span className="text-white">🌾</span>
              </div>
              <span className="font-display text-[21px] font-bold leading-none tracking-[-0.02em] text-gray-900">
                AgriConnect
              </span>
            </Link>
            <LanguageToggle className="ml-3 hidden xl:flex" />
          </div>

          {/* Full navigation links: only from xl up */}
          <div className="hidden xl:flex items-center gap-0.5">
            {NAV_LINKS.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.to === "/"} className={navLinkClass(DESKTOP_LINK_BASE)}>
                {t(link.key)}
              </NavLink>
            ))}
          </div>

          {/* Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <ThemeToggle />
            {isLoggedIn && <UnreadBadge />}

            {/* Guest login: one shared LoginPopover. Its trigger only shows from xl up, but
                its box is outside any hidden ancestor, so the mobile menu opens the same box. */}
            {!isLoggedIn && (
              <LoginPopover
                open={loginOpen}
                onOpenChange={handleLoginOpenChange}
                label={t("nav.login")}
                className={DESKTOP_LOGIN_CLASS}
              />
            )}

            {/* Auth actions in the top bar only on the desktop layout */}
            <div className="hidden xl:flex items-center gap-2">
              {!isLoggedIn ? (
                <SignupDialog>
                  <Button type="button" className={DESKTOP_JOIN_CLASS}>
                    {t("nav.join")}
                  </Button>
                </SignupDialog>
              ) : (
                <>
                  <Link
                    to="/profile"
                    aria-label={t("nav.profile")}
                    className="hidden xl:block shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600/60 focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                  >
                    <img
                      src={avatarSrc}
                      alt=""
                      className="h-9 w-9 rounded-full object-cover ring-2 ring-green-600/60 ring-offset-2 ring-offset-surface hover:ring-green-600"
                    />
                  </Link>
                  <button type="button" onClick={handleLogout} className={DESKTOP_LOGOUT_CLASS}>
                    {t("nav.logout")}
                  </button>
                </>
              )}
            </div>

            {/* Menu button below xl */}
            <button
              ref={menuButtonRef}
              type="button"
              onClick={toggleMenu}
              aria-label={menuOpen ? t("nav.closeMenu") : t("nav.openMenu")}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-gray-700 transition-colors hover:bg-green-50 hover:text-green-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600/60 xl:hidden"
            >
              {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {/* Mobile panel (below xl). UI6 motion: fade + 8px slide in (~180 ms ease-out),
            opacity-only exit (~120 ms); reduced motion skips both. */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              key="mobile-nav-menu"
              id="mobile-nav-menu"
              initial={reduceMotion ? false : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 1, transition: { duration: 0 } } : { opacity: 0, transition: { duration: 0.12 } }}
              transition={reduceMotion ? { duration: 0 } : { duration: 0.18, ease: "easeOut" }}
              className="absolute inset-x-0 top-full z-40 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-gray-300 bg-surface px-4 pb-6 pt-2 shadow-card-hover sm:px-6 xl:hidden"
            >
              {/* Language row */}
              <div className="flex items-center justify-between border-b border-gray-100 py-3">
                <span className="text-sm font-medium text-gray-700">{t("nav.language")}</span>
                <LanguageToggle />
              </div>

              {/* Stacked navigation links */}
              <div className="flex flex-col">
                {NAV_LINKS.map((link) => (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    end={link.to === "/"}
                    onClick={closeMenu}
                    className={navLinkClass(MOBILE_LINK_BASE)}
                  >
                    {t(link.key)}
                  </NavLink>
                ))}
              </div>

              {/* Auth block */}
              <div className="mt-2 border-t border-gray-100 pt-3">
                {!isLoggedIn ? (
                  <div className="flex flex-col gap-2">
                    {/* Closes the menu; the shared LoginPopover's box stays visible below the nav */}
                    <button type="button" onClick={() => handleLoginOpenChange(true)} className={MENU_LOGIN_CLASS}>
                      {t("nav.login")}
                    </button>
                    <SignupDialog>
                      <Button type="button" className={MENU_JOIN_CLASS} onClick={closeMenu}>
                        {t("nav.join")}
                      </Button>
                    </SignupDialog>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <Link
                      to="/profile"
                      onClick={closeMenu}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-base font-medium text-gray-700 transition-colors hover:bg-gray-50 hover:text-green-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600/50"
                    >
                      <img
                        src={avatarSrc}
                        alt=""
                        className="h-9 w-9 rounded-full object-cover ring-2 ring-green-600/60 ring-offset-2 ring-offset-surface"
                      />
                      {t("nav.profile")}
                    </Link>
                    <button type="button" onClick={handleLogout} className={MENU_LOGOUT_CLASS}>
                      {t("nav.logout")}
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
    </MotionConfig>
  );
}
