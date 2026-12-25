import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import LanguageProvider from "@/i18n/LanguageProvider";
import LoginPage from "@/features/auth/pages/LoginPage";

const mocks = vi.hoisted(() => ({
  login: vi.fn(),
  loginRequest: vi.fn(),
}));

vi.mock("@/context/authContext", () => ({
  useAuth: () => ({ login: mocks.login }),
}));
vi.mock("@/features/auth/api", () => ({
  login: mocks.loginRequest,
  register: vi.fn(),
  logout: vi.fn(),
  forgotPassword: vi.fn(),
  resetPassword: vi.fn(),
}));

function renderLogin(path) {
  return render(
    <LanguageProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
        </Routes>
      </MemoryRouter>
    </LanguageProvider>
  );
}

function fillLogin(container) {
  fireEvent.change(container.querySelector('input[name="email"]'), {
    target: { value: "karim@example.com" },
  });
  fireEvent.change(container.querySelector('input[name="password"]'), {
    target: { value: "secret-password" },
  });
}

describe("FE-5.6 suspended account at login", () => {
  beforeEach(() => {
    mocks.login.mockReset();
    mocks.loginRequest.mockReset();
  });

  it("shows the logged-out notice above the login form after the suspended redirect", () => {
    renderLogin("/login?suspended=1");

    const notice = screen.getByRole("alert");
    expect(notice.textContent).toContain("Your account has been suspended. You've been logged out.");
    expect(notice.querySelector(".lucide-ban")).toBeTruthy();
    const email = document.querySelector('input[name="email"]');
    expect(notice.compareDocumentPosition(email) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Welcome Back" })).toBeTruthy();
  });

  it("shows no suspended notice on a normal login visit", () => {
    renderLogin("/login");

    expect(screen.queryByText(/account has been suspended/i)).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows the backend suspended message inline when a suspended account tries to log in", async () => {
    mocks.loginRequest.mockRejectedValue({
      response: {
        status: 403,
        data: {
          success: false,
          error: "Your account has been suspended.",
          message: "Your account has been suspended.",
          code: "ACCOUNT_SUSPENDED",
        },
      },
    });
    const { container } = renderLogin("/login");
    fillLogin(container);

    fireEvent.click(screen.getByRole("button", { name: "Log In" }));

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toBe("Your account has been suspended.");
    expect(mocks.loginRequest).toHaveBeenCalledWith("karim@example.com", "secret-password");
    expect(mocks.login).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Log In" }).disabled).toBe(false);
    expect(screen.queryByText(/logged out/i)).toBeNull();
  });

  it("still shows the API message for a normal wrong-password refusal", async () => {
    mocks.loginRequest.mockRejectedValue({
      response: { status: 401, data: { error: "Invalid Credentials" } },
    });
    const { container } = renderLogin("/login");
    fillLogin(container);

    fireEvent.click(screen.getByRole("button", { name: "Log In" }));

    expect(await screen.findByRole("alert")).toHaveProperty("textContent", "Invalid Credentials");
    expect(mocks.login).not.toHaveBeenCalled();
  });
});
