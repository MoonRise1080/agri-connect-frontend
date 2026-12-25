import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import LanguageProvider from "@/i18n/LanguageProvider";
import ProfilePage from "@/features/profile/pages/ProfilePage";

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
}));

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

function view() {
  return (
    <LanguageProvider>
      <ProfilePage />
    </LanguageProvider>
  );
}

describe("FE-5.5 Blocked users in the profile page", () => {
  beforeEach(() => {
    mocks.useAuth.mockReset();
    mocks.useAuth.mockReturnValue({ user, isProfileComplete: true });
  });

  it("shows the Blocked users section below the profile details in view mode", () => {
    render(view());

    const blocked = screen.getByTestId("blocked-users");
    const details = screen.getByText("Show my phone number on my listings");
    expect(blocked).toBeTruthy();
    expect(screen.queryByTestId("profile-form")).toBeNull();
    expect(details.compareDocumentPosition(blocked) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("hides the Blocked users section while editing the profile and brings it back after Cancel", () => {
    render(view());
    expect(screen.getByTestId("blocked-users")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Edit profile" }));
    expect(screen.getByTestId("profile-form")).toBeTruthy();
    expect(screen.queryByTestId("blocked-users")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Cancel edit" }));
    expect(screen.getByTestId("blocked-users")).toBeTruthy();
    expect(screen.queryByTestId("profile-form")).toBeNull();
  });
});
