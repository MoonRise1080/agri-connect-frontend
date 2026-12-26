import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { DropdownMenu } from "radix-ui";
import {
  Activity,
  ArrowLeft,
  ChevronDown,
  Flag,
  LayoutDashboard,
  LogOut,
  Menu,
  Newspaper,
  PhoneOutgoing,
  ShieldCheck,
  Sprout,
  Tractor,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/context/authContext";
import { useI18n } from "@/i18n/languageContext";
import { AVATAR } from "@/constants/profile";

const MAIN_LINKS = [
  { to: "/admin", labelKey: "admin.nav.overview", icon: LayoutDashboard, end: true },
  { to: "/admin/reports", labelKey: "admin.nav.reports", icon: Flag },
  { to: "/admin/users", labelKey: "admin.nav.users", icon: Users },
];

const CONTENT_LINKS = [
  { to: "/admin/produce", labelKey: "admin.nav.produce", icon: Sprout },
  { to: "/admin/equipment", labelKey: "admin.nav.equipment", icon: Tractor },
  { to: "/admin/blog", labelKey: "admin.nav.blog", icon: Newspaper },
  { to: "/admin/contact-reveals", labelKey: "admin.nav.contactReveals", icon: PhoneOutgoing },
  { to: "/admin/activity", labelKey: "admin.nav.activity", icon: Activity },
];

const RAIL_FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80";
const RAIL_LINK = `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${RAIL_FOCUS}`;
const RAIL_ACTIVE = "bg-white font-semibold text-brand-800 shadow-sm";
const RAIL_INACTIVE = "text-white/80 hover:bg-white/10 hover:text-white";
const CANVAS_FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600/60";
const MENU_ITEM =
  "flex cursor-pointer select-none items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium text-gray-700 outline-none transition-colors data-[highlighted]:bg-gray-100 data-[highlighted]:text-gray-900";

function railLinkClass({ isActive }) {
  return `${RAIL_LINK} ${isActive ? RAIL_ACTIVE : RAIL_INACTIVE}`;
}

function BrandMark() {
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-brand-800">
      <ShieldCheck className="h-5 w-5" aria-hidden="true" />
    </span>
  );
}

function AdminBrand() {
  const { t } = useI18n();
  return (
    <div className="flex shrink-0 items-center gap-3 px-5 pb-4 pt-5">
      <BrandMark />
      <div className="min-w-0">
        <p className="truncate font-display text-xl font-bold leading-tight tracking-[-0.02em] text-white">
          {t("admin.brand")}
        </p>
        <p className="mt-0.5 text-xs font-medium text-white/75">{t("admin.brandSub")}</p>
      </div>
    </div>
  );
}

function AdminNav({ onNavigate }) {
  const { t } = useI18n();
  // The icon is read into a local capitalised const: lint can't see JSX use of a
  // capitalised destructured function argument (CLAUDE.md convention).
  const renderLink = (item) => {
    const LinkIcon = item.icon;
    return (
      <NavLink key={item.to} to={item.to} end={item.end} onClick={onNavigate} className={railLinkClass}>
        <LinkIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
        {t(item.labelKey)}
      </NavLink>
    );
  };

  return (
    <nav
      aria-label={t("admin.navLabel")}
      className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-3 pb-4 pt-2"
    >
      {MAIN_LINKS.map(renderLink)}
      <p className="mt-5 px-3 pb-1.5 text-xs font-semibold text-white/75">{t("admin.nav.content")}</p>
      {CONTENT_LINKS.map(renderLink)}
    </nav>
  );
}

/** Avatar trigger + account menu (name/email, Back to site, Logout). */
function AccountMenu({ user, onLogout }) {
  const { t } = useI18n();
  const avatarSrc = user?.avatar_url || AVATAR.fallback;

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={t("admin.accountMenu")}
          className={`inline-flex h-10 items-center gap-2 rounded-full p-1 text-gray-900 transition-colors hover:bg-gray-200/70 sm:pr-3 ${CANVAS_FOCUS}`}
        >
          <img
            src={avatarSrc}
            alt=""
            className="h-8 w-8 shrink-0 rounded-full object-cover ring-2 ring-brand-600/30"
          />
          <span className="hidden max-w-[10rem] truncate text-sm font-semibold sm:inline">{user?.name}</span>
          <ChevronDown className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 min-w-60 rounded-xl border border-gray-200 bg-surface p-1.5 shadow-card focus:outline-none"
        >
          <DropdownMenu.Label className="px-2.5 py-2">
            <span className="block truncate text-sm font-semibold text-gray-900">{user?.name}</span>
            {user?.email && <span className="block truncate text-xs text-gray-500">{user.email}</span>}
          </DropdownMenu.Label>
          <DropdownMenu.Separator className="my-1 h-px bg-gray-200" />
          <DropdownMenu.Item asChild>
            <Link to="/" className={MENU_ITEM}>
              <ArrowLeft className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
              {t("admin.backToSite")}
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item onSelect={onLogout} className={MENU_ITEM}>
            <LogOut className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
            {t("admin.logout")}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

/**
 * Admin panel shell (FE-9.1, decisions UI16 + UI23). "Field Office" look: a deep brand-800
 * rail in both modes with a white active tab and Bricolage Grotesque for the brand; the
 * workspace sits on the gray-50 / page canvas with a frameless top row whose only control is
 * the account menu (name + email, Back to site, Logout). No market Navbar/Footer, no
 * bg-canvas and no pattern. Below lg the rail collapses behind a menu button into a 288px
 * modal drawer that closes on route change, Escape, backdrop click and its close button.
 * Route content renders through <Outlet /> inside <main>.
 */
export default function AdminLayout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { t } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const panelRef = useRef(null);

  // Close the mobile drawer on any navigation
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // Focus the drawer when it opens; Escape closes it and refocuses the menu button at once.
  useEffect(() => {
    if (!menuOpen) return undefined;
    panelRef.current?.focus();
    const handleKeyDown = (event) => {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      menuButtonRef.current?.focus();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  const closeMenu = () => {
    setMenuOpen(false);
    menuButtonRef.current?.focus();
  };

  // Always ends the session locally, even if the server call fails (AuthProvider handles that)
  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate("/");
  };

  return (
    <div className="flex min-h-screen bg-gray-50 font-prose text-gray-900">
      {/* Deep-green rail from lg up; below that the same rail lives in the drawer */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col bg-brand-800 text-white lg:flex">
        <AdminBrand />
        <AdminNav />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 bg-gray-50 px-4 sm:px-6 lg:px-8">
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label={t("admin.openMenu")}
            aria-expanded={menuOpen}
            aria-controls="admin-mobile-menu"
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-gray-700 transition-colors hover:bg-gray-200/70 hover:text-gray-900 lg:hidden ${CANVAS_FOCUS}`}
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <Link
            to="/admin"
            aria-label={t("admin.brandHome")}
            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-800 text-white transition-colors hover:bg-brand-700 lg:hidden ${CANVAS_FOCUS}`}
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </Link>

          <div className="ml-auto flex min-w-0 items-center">
            <AccountMenu user={user} onLogout={handleLogout} />
          </div>
        </header>

        <main className="min-w-0 flex-1 px-4 pb-10 pt-2 sm:px-6 lg:px-8 lg:pt-4">
          <div className="mx-auto w-full max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Mobile drawer below lg: the rail in a modal panel */}
      {menuOpen && (
        <>
          <div
            data-testid="admin-mobile-backdrop"
            aria-hidden="true"
            onClick={closeMenu}
            className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          />
          <div
            id="admin-mobile-menu"
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={t("admin.menuLabel")}
            tabIndex={-1}
            className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col bg-brand-800 text-white shadow-xl focus:outline-none lg:hidden"
          >
            <div className="flex shrink-0 items-start justify-between gap-2 pr-3">
              <AdminBrand />
              <button
                type="button"
                onClick={closeMenu}
                aria-label={t("admin.closeMenu")}
                className={`mt-4 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/10 hover:text-white ${RAIL_FOCUS}`}
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <AdminNav onNavigate={() => setMenuOpen(false)} />
          </div>
        </>
      )}
    </div>
  );
}
