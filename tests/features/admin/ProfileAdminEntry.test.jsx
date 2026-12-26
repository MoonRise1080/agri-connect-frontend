import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import LanguageProvider from "@/i18n/LanguageProvider";
import ProfilePage from "@/features/profile/pages/ProfilePage";

const mocks = vi.hoisted(() => ({ useAuth: vi.fn() }));

vi.mock("@/context/authContext", () => ({ useAuth: mocks.useAuth }));
vi.mock("@/components/layout/Navbar", () => ({ default: () => null }));
vi.mock("@/components/layout/Footer", () => ({ default: () => null }));
vi.mock("@/features/profile/components/ProfileCompletionBanner", () => ({ default: () => null }));
vi.mock("@/features/messaging/components/ChatPromptBanner", () => ({ default: () => null }));
vi.mock("@/features/profile/components/ProfileForm", () => ({
  default: ({ onCancel }) => (
    <div data-testid="profile-form">
      <button type="button" onClick={onCancel}>
        Cancel edit
      </button>
    </div>
  ),
}));
vi.mock("@/features/moderation/components/BlockedUsersSection", () => ({
  default: () => <section data-testid="blocked-users">Blocked users</section>,
}));

const user = {
  id: 1,
  name: "Rahim",
  email: "rahim@example.com",
  avatar_url: null,
  phone: "+8801712345678",
  nid_masked: "********7890",
  division: "Dhaka",
  district: "Dhaka",
  upazila: "Savar",
  address_line: "Road 1",
  show_phone_on_listings: true,
  created_at: "2026-01-01T00:00:00.000Z",
};

function renderProfile(profile) {
  mocks.useAuth.mockReturnValue({ user: profile, isProfileComplete: true });
  return render(
    <LanguageProvider>
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>
    </LanguageProvider>
  );
}

// FE-9.1.6 / UI16: the profile page (view mode only) shows an "Admin panel" link to /admin
// only when user.is_admin; the Navbar is untouched.
describe("FE-9.1 admin panel entry on the profile page", () => {
  beforeEach(() => {
    mocks.useAuth.mockReset();
  });

  it("shows an Admin panel link to /admin in view mode for admins", () => {
    renderProfile({ ...user, is_admin: true });

    const link = screen.getByRole("link", { name: /Admin panel/ });
    expect(link.getAttribute("href")).toBe("/admin");
    expect(screen.queryByTestId("profile-form")).toBeNull();
    expect(screen.getByTestId("blocked-users")).toBeTruthy();
  });

  it("hides the admin entry for non-admins", () => {
    renderProfile({ ...user, is_admin: false });

    expect(screen.queryByRole("link", { name: /Admin panel/ })).toBeNull();
    expect(screen.getByTestId("blocked-users")).toBeTruthy();
  });

  it("hides the admin entry when is_admin is missing from the user payload", () => {
    renderProfile({ ...user });

    expect(screen.queryByRole("link", { name: /Admin panel/ })).toBeNull();
  });

  it("hides the admin entry while editing the profile and shows it again after Cancel", () => {
    renderProfile({ ...user, is_admin: true });
    expect(screen.getByRole("link", { name: /Admin panel/ })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Edit profile" }));

    expect(screen.getByTestId("profile-form")).toBeTruthy();
    expect(screen.queryByRole("link", { name: /Admin panel/ })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Cancel edit" }));

    expect(screen.getByRole("link", { name: /Admin panel/ })).toBeTruthy();
    expect(screen.queryByTestId("profile-form")).toBeNull();
  });
});
