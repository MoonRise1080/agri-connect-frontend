import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import RequireAdmin from "@/components/routing/RequireAdmin";

const mocks = vi.hoisted(() => ({ useAuth: vi.fn() }));

vi.mock("@/context/authContext", () => ({ useAuth: mocks.useAuth }));
vi.mock("@/components/LoadingScreen", () => ({
  default: ({ message }) => <div data-testid="loading-screen">{message}</div>,
}));

function LoginLocation() {
  const location = useLocation();
  return <div data-testid="login-page">login:{location.search}</div>;
}

function renderGuard(auth, { initialEntry = "/admin" } = {}) {
  mocks.useAuth.mockReturnValue(auth);
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route
          path="/admin/*"
          element={
            <RequireAdmin>
              <div data-testid="admin-content">Admin content</div>
            </RequireAdmin>
          }
        />
        <Route path="/login" element={<LoginLocation />} />
        <Route path="/" element={<div data-testid="home-page">Home</div>} />
      </Routes>
    </MemoryRouter>
  );
}

// FE-9.1.3 / UI16: guests go to /login?redirect=..., logged-in non-admins go to /,
// admins see the children; the backend's `admin` middleware stays the authority.
describe("FE-9.1 RequireAdmin guard", () => {
  beforeEach(() => {
    mocks.useAuth.mockReset();
  });

  it("shows the loading screen while the session is still being checked", () => {
    renderGuard({ loading: true, isAuthenticated: false, user: null });

    expect(screen.getByTestId("loading-screen")).toBeTruthy();
    expect(screen.queryByTestId("admin-content")).toBeNull();
    expect(screen.queryByTestId("login-page")).toBeNull();
    expect(screen.queryByTestId("home-page")).toBeNull();
  });

  it("sends a guest to /login and keeps the full admin path and query as the redirect", () => {
    renderGuard(
      { loading: false, isAuthenticated: false, user: null },
      { initialEntry: "/admin/reports?status=ai_failed&page=2" }
    );

    expect(screen.getByTestId("login-page").textContent).toBe(
      "login:?redirect=%2Fadmin%2Freports%3Fstatus%3Dai_failed%26page%3D2"
    );
    expect(screen.queryByTestId("admin-content")).toBeNull();
  });

  it("redirects a guest on the bare /admin path to /login?redirect=%2Fadmin", () => {
    renderGuard({ loading: false, isAuthenticated: false, user: null });

    expect(screen.getByTestId("login-page").textContent).toBe("login:?redirect=%2Fadmin");
  });

  it("redirects a logged-in non-admin to / and never renders admin children", () => {
    renderGuard(
      {
        loading: false,
        isAuthenticated: true,
        user: { id: 7, name: "Rahim", is_admin: false },
      },
      { initialEntry: "/admin/users" }
    );

    expect(screen.getByTestId("home-page")).toBeTruthy();
    expect(screen.queryByTestId("admin-content")).toBeNull();
    expect(screen.queryByTestId("login-page")).toBeNull();
  });

  it("treats a missing user object (or missing is_admin) as a non-admin", () => {
    const first = renderGuard({ loading: false, isAuthenticated: true, user: null });
    expect(screen.getByTestId("home-page")).toBeTruthy();
    expect(screen.queryByTestId("admin-content")).toBeNull();
    first.unmount();

    renderGuard({ loading: false, isAuthenticated: true, user: { id: 8, name: "Karim" } });
    expect(screen.getByTestId("home-page")).toBeTruthy();
    expect(screen.queryByTestId("admin-content")).toBeNull();
  });

  it("renders admin children for a logged-in admin", () => {
    renderGuard(
      {
        loading: false,
        isAuthenticated: true,
        user: { id: 1, name: "Nusrat", is_admin: true },
      },
      { initialEntry: "/admin/reports" }
    );

    expect(screen.getByTestId("admin-content")).toBeTruthy();
    expect(screen.queryByTestId("login-page")).toBeNull();
    expect(screen.queryByTestId("home-page")).toBeNull();
  });
});
