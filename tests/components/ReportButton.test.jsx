import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import LanguageProvider from "@/i18n/LanguageProvider";
import ReportButton from "@/features/moderation/components/ReportButton";
import { submitReport } from "@/features/moderation/api";

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  openAuthPrompt: vi.fn(),
}));

vi.mock("@/context/authContext", () => ({ useAuth: mocks.useAuth }));
vi.mock("@/features/auth/authPromptContext", () => ({
  useAuthPrompt: () => ({ openAuthPrompt: mocks.openAuthPrompt }),
}));
vi.mock("@/features/moderation/api", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, submitReport: vi.fn() };
});

const GUEST_REASON = "Log in or sign up to report this content.";

const loggedIn = {
  isAuthenticated: true,
  loading: false,
  isProfileComplete: true,
  user: { id: 1, name: "Rahim" },
};
const guest = { isAuthenticated: false, loading: false, isProfileComplete: false, user: null };

function ui(props = {}, auth = loggedIn) {
  mocks.useAuth.mockReturnValue(auth);
  return (
    <LanguageProvider>
      <ReportButton reportableType="produce" reportableId={12} {...props} />
    </LanguageProvider>
  );
}

describe("FE-5.3 ReportButton", () => {
  beforeEach(() => {
    submitReport.mockReset();
    mocks.useAuth.mockReset();
    mocks.openAuthPrompt.mockReset();
  });

  it("labels the quiet trigger by target and opens no dialog until clicked", () => {
    const { rerender } = render(ui());
    expect(screen.getByRole("button", { name: "Report listing" })).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();

    rerender(ui({ reportableType: "equipment", reportableId: 5 }));
    expect(screen.getByRole("button", { name: "Report listing" })).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();

    rerender(ui({ reportableType: "blog", reportableId: 21 }));
    expect(screen.getByRole("button", { name: "Report post" })).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(submitReport).not.toHaveBeenCalled();
  });

  it("asks a guest to log in instead of opening the report dialog", () => {
    render(ui({}, guest));

    fireEvent.click(screen.getByRole("button", { name: "Report listing" }));

    expect(mocks.openAuthPrompt).toHaveBeenCalledTimes(1);
    expect(mocks.openAuthPrompt).toHaveBeenCalledWith(GUEST_REASON);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(submitReport).not.toHaveBeenCalled();
  });

  it("opens the shared dialog for a logged-in user even with an incomplete profile, and sends only type, id, reason and details", async () => {
    submitReport.mockResolvedValue({ id: 91, status: "pending_ai" });
    render(ui({}, { isAuthenticated: true, loading: false, isProfileComplete: false, user: { id: 1 } }));

    fireEvent.click(screen.getByRole("button", { name: "Report listing" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Report listing")).toBeTruthy();
    expect(within(dialog).queryByText(/shared with our moderation team/i)).toBeNull();
    expect(mocks.openAuthPrompt).not.toHaveBeenCalled();

    fireEvent.click(within(dialog).getByRole("radio", { name: "Fake or misleading" }));
    fireEvent.change(within(dialog).getByLabelText("More details (optional)"), {
      target: { value: "  The price is wrong  " },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Submit report" }));

    expect(await within(dialog).findByText("Thanks, we'll review it")).toBeTruthy();
    expect(submitReport).toHaveBeenCalledTimes(1);
    const body = submitReport.mock.calls[0][0];
    expect(body).toEqual({
      reportable_type: "produce",
      reportable_id: 12,
      reason: "fake_misleading",
      details: "The price is wrong",
    });
    expect(Object.keys(body).sort()).toEqual(["details", "reason", "reportable_id", "reportable_type"]);
    expect(submitReport.mock.calls[0]).toHaveLength(1);

    fireEvent.click(within(dialog).getByRole("button", { name: "Done" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("omits details when empty and sends nothing extra for a blog post", async () => {
    submitReport.mockResolvedValue({ id: 92, status: "pending_ai" });
    render(ui({ reportableType: "blog", reportableId: 21 }));

    fireEvent.click(screen.getByRole("button", { name: "Report post" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Report post")).toBeTruthy();

    fireEvent.click(within(dialog).getByRole("radio", { name: "Spam" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Submit report" }));

    expect(await within(dialog).findByText("Thanks, we'll review it")).toBeTruthy();
    expect(submitReport).toHaveBeenCalledWith({
      reportable_type: "blog",
      reportable_id: 21,
      reason: "spam",
    });
  });

  it("does nothing while the session is still loading", () => {
    render(ui({}, { isAuthenticated: false, loading: true, isProfileComplete: false, user: null }));
    const button = screen.getByRole("button", { name: "Report listing" });

    expect(button.disabled).toBe(true);
    fireEvent.click(button);
    expect(mocks.openAuthPrompt).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
