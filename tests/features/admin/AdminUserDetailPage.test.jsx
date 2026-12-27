import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import LanguageProvider from "@/i18n/LanguageProvider";
import { formatDateTime, formatShortDate } from "@/lib/format";
import AdminUserDetailPage from "@/features/admin/pages/AdminUserDetailPage";

const mocks = vi.hoisted(() => ({
  getAdminUser: vi.fn(),
  suspendAdminUser: vi.fn(),
  unsuspendAdminUser: vi.fn(),
  useAuth: vi.fn(),
}));

vi.mock("@/features/admin/api", () => ({
  getAdminUser: mocks.getAdminUser,
  suspendAdminUser: mocks.suspendAdminUser,
  unsuspendAdminUser: mocks.unsuspendAdminUser,
}));
vi.mock("@/context/authContext", () => ({ useAuth: mocks.useAuth }));

const ADMIN = { id: 1, name: "Nusrat Jahan" };

// Backend GET /api/admin/users/{id} detail (AdminUserResource, BE-9.3).
const USER = {
  id: 7,
  name: "Karim Ahmed",
  avatar_url: null,
  district: "Tangail",
  member_since: "2026-01-15",
  email: "karim@example.test",
  phone: "+8801712345678",
  nid_masked: "********7890",
  has_nid: true,
  role: "user",
  suspended_at: null,
  last_active_at: "2026-12-26T10:00:00+00:00",
  created_at: "2026-01-15T08:00:00+00:00",
  produce_count: 1234,
  equipment_count: 3,
  blog_count: 2,
  reports_filed_count: 5,
  reports_against_count: 6,
  contact_reveals_given_count: 7,
  contact_reveals_received_count: 8,
};

const makeUser = (overrides = {}) => ({ ...USER, ...overrides });

const CASCADE_WARNING =
  "All non-resolved reports about this user and all reports they filed will be resolved.";
const CASCADE_HINT =
  "Reports about this user are closed with Suspend user; reports they filed are closed with No action. Unsuspending later does not reopen them.";
const SUSPEND_EFFECT =
  "They are logged out at once and can't log in again. Their listings stay visible but can't be contacted.";

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function apiError(status, message, code) {
  return {
    response: {
      status,
      data: { error: message, message, ...(code ? { code } : {}) },
    },
  };
}

function renderPage(entry = "/admin/users/7") {
  return render(
    <LanguageProvider>
      <MemoryRouter initialEntries={[entry]}>
        <Routes>
          <Route path="/admin/users" element={<div data-testid="users-list-page">Users</div>} />
          <Route path="/admin/users/:id" element={<AdminUserDetailPage />} />
          <Route path="/admin/reports" element={<div data-testid="reports-queue">Reports</div>} />
        </Routes>
      </MemoryRouter>
    </LanguageProvider>
  );
}

async function renderLoaded(user = makeUser(), entry = "/admin/users/7") {
  mocks.getAdminUser.mockResolvedValue(user);
  const view = renderPage(entry);
  await screen.findByRole("heading", { level: 2, name: "Account" });
  return view;
}

const panelByHeading = (name) =>
  screen.getByRole("heading", { level: 2, name }).closest("section");
const pageHeader = () => screen.getByRole("heading", { level: 1 }).closest("header");
const flat = (element) => element.textContent.replace(/\s+/g, " ").trim();
const tileValue = (label) =>
  flat(within(panelByHeading("Activity")).getByText(label).parentElement.querySelector("dd"));

// FE-9.5.3 / UI19: /admin/users/:id shows the public profile, admin-only account fields and
// activity counts; admins can suspend (optional reason ≤ 500 + cascade warning) or unsuspend.
describe("FE-9.5 AdminUserDetailPage", () => {
  beforeEach(() => {
    mocks.getAdminUser.mockReset();
    mocks.suspendAdminUser.mockReset();
    mocks.unsuspendAdminUser.mockReset();
    mocks.useAuth.mockReset();
    mocks.useAuth.mockReturnValue({ user: ADMIN });
  });

  it("shows the back link, a User #{id} heading and a loading skeleton while the user loads", async () => {
    const pending = deferred();
    mocks.getAdminUser.mockReturnValue(pending.promise);
    renderPage();

    expect(mocks.getAdminUser).toHaveBeenCalledWith("7");
    const heading = screen.getByRole("heading", { level: 1, name: "User #7" });
    expect(heading.className).toContain("font-display");
    const back = screen.getByRole("link", { name: "Back to users" });
    expect(back.getAttribute("href")).toBe("/admin/users");
    expect(screen.queryByText("Account details, content counts and moderation status.")).toBeNull();

    const loading = screen.getByRole("status");
    expect(loading.getAttribute("aria-busy")).toBe("true");
    expect(loading.textContent).toContain("Loading the user");
    expect(loading.querySelector(".animate-pulse")).toBeTruthy();
    expect(screen.queryByRole("heading", { level: 2, name: "Account" })).toBeNull();

    await act(async () => {
      pending.resolve(makeUser());
    });

    expect(
      await screen.findByRole("heading", { level: 1, name: "Karim Ahmed" })
    ).toBeTruthy();
    expect(
      screen.getByText("Account details, content counts and moderation status.")
    ).toBeTruthy();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("shows the load error with Try again and refetches the user", async () => {
    mocks.getAdminUser.mockRejectedValueOnce(apiError(404, "User not found.", "USER_NOT_FOUND"));
    renderPage();

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("User not found.");
    expect(screen.getByRole("heading", { level: 1, name: "User #7" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Back to users" }).getAttribute("href")).toBe(
      "/admin/users"
    );

    mocks.getAdminUser.mockResolvedValueOnce(makeUser());
    fireEvent.click(within(alert).getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("heading", { level: 2, name: "Account" })).toBeTruthy();
    expect(mocks.getAdminUser).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("heading", { level: 1, name: "Karim Ahmed" })).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("falls back to the generic load error copy when the API gives no message", async () => {
    mocks.getAdminUser.mockRejectedValueOnce(new Error("offline"));
    renderPage();

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Couldn't load this user. Please try again.");
    expect(within(alert).getByRole("button", { name: "Try again" })).toBeTruthy();
  });

  it("shows the profile card, account fields and all activity counts, with a link to the reports queue", async () => {
    await renderLoaded();

    const profile = within(panelByHeading("Profile"));
    expect(profile.getByText("Karim Ahmed")).toBeTruthy();
    expect(profile.getByText("#7")).toBeTruthy();
    expect(profile.getByText("Tangail")).toBeTruthy();
    expect(profile.getByText(`Member since ${formatShortDate(USER.member_since)}`)).toBeTruthy();
    expect(panelByHeading("Profile").querySelector("img").getAttribute("src")).toBe(
      "/images/user-avatar.png"
    );

    const account = within(panelByHeading("Account"));
    expect(account.getByText("Email")).toBeTruthy();
    expect(account.getByText("karim@example.test")).toBeTruthy();
    expect(account.getByText("Phone")).toBeTruthy();
    expect(account.getByText("+8801712345678")).toBeTruthy();
    expect(account.getByText("NID")).toBeTruthy();
    expect(account.getByText("********7890")).toBeTruthy();
    expect(account.getByText("Role")).toBeTruthy();
    expect(account.getByText("User")).toBeTruthy();
    expect(account.getByText("Status")).toBeTruthy();
    expect(account.getByText("Active")).toBeTruthy();
    expect(account.queryByText("Suspended")).toBeNull();
    expect(account.queryByText(/Suspended since/)).toBeNull();
    expect(account.getByText("Joined")).toBeTruthy();
    expect(account.getByText(formatShortDate(USER.created_at))).toBeTruthy();
    expect(account.getByText("Last active")).toBeTruthy();
    expect(account.getByText(formatDateTime(USER.last_active_at))).toBeTruthy();

    expect(tileValue("Produce listings")).toBe("1,234");
    expect(tileValue("Equipment listings")).toBe("3");
    expect(tileValue("Blog posts")).toBe("2");
    expect(tileValue("Reports filed")).toBe("5");
    expect(tileValue("Reports against")).toBe("6");
    expect(tileValue("Given")).toBe("7");
    expect(tileValue("Received")).toBe("8");

    const activity = within(panelByHeading("Activity"));
    const reportsLink = activity.getByRole("link", { name: "Open reports" });
    expect(reportsLink.getAttribute("href")).toBe("/admin/reports");
    expect(
      activity.getByText("Open the full queue to review reports filed by or about this user.")
    ).toBeTruthy();

    expect(within(pageHeader()).getByRole("button", { name: "Suspend user" })).toBeTruthy();
    expect(within(pageHeader()).queryByRole("button", { name: "Unsuspend user" })).toBeNull();
  });

  it("shows fallbacks for a missing NID, phone and last activity, and the suspended state", async () => {
    const suspended = makeUser({
      avatar_url: "https://example.test/karim.jpg",
      phone: null,
      nid_masked: null,
      has_nid: false,
      role: "admin",
      suspended_at: "2026-12-20T09:00:00+00:00",
      last_active_at: null,
    });
    await renderLoaded(suspended);

    expect(panelByHeading("Profile").querySelector("img").getAttribute("src")).toBe(
      "https://example.test/karim.jpg"
    );
    const account = within(panelByHeading("Account"));
    expect(account.getAllByText("Not provided")).toHaveLength(2);
    expect(account.getByText("Admin")).toBeTruthy();
    expect(account.getByText("Suspended")).toBeTruthy();
    expect(
      account.getByText(`Suspended since ${formatDateTime(suspended.suspended_at)}`)
    ).toBeTruthy();
    expect(account.getByText("Never")).toBeTruthy();

    expect(within(pageHeader()).getByText("Suspended")).toBeTruthy();
    expect(within(pageHeader()).getByRole("button", { name: "Unsuspend user" })).toBeTruthy();
    expect(within(pageHeader()).queryByRole("button", { name: "Suspend user" })).toBeNull();
  });

  it("renders user text as plain text, never HTML", async () => {
    await renderLoaded(
      makeUser({ name: '<img src=x onerror="window.__pwned=1">', district: "<b>Dhaka</b>" })
    );

    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading.textContent).toBe('<img src=x onerror="window.__pwned=1">');
    expect(heading.querySelector("img")).toBeNull();
    expect(document.querySelector('img[src="x"]')).toBeNull();
    expect(within(panelByHeading("Profile")).getByText("<b>Dhaka</b>")).toBeTruthy();
  });

  it("hides Suspend and shows a note on the admin's own account page", async () => {
    mocks.useAuth.mockReturnValue({ user: { id: 7, name: "Karim Ahmed" } });
    await renderLoaded();

    expect(within(pageHeader()).queryByRole("button", { name: "Suspend user" })).toBeNull();
    expect(within(pageHeader()).queryByRole("button", { name: "Unsuspend user" })).toBeNull();
    expect(within(pageHeader()).getByText("This is your own account.")).toBeTruthy();
    expect(within(pageHeader()).getByText("Active")).toBeTruthy();
  });

  it("opens the suspend dialog with the cascade warning, optional reason counter and Cancel", async () => {
    await renderLoaded();

    fireEvent.click(within(pageHeader()).getByRole("button", { name: "Suspend user" }));
    const dialog = await screen.findByRole("alertdialog");

    expect(within(dialog).getByRole("heading", { name: "Suspend Karim Ahmed?" })).toBeTruthy();
    expect(within(dialog).getByText("You are about to suspend Karim Ahmed (#7).")).toBeTruthy();
    expect(within(dialog).getByText(SUSPEND_EFFECT)).toBeTruthy();
    expect(within(dialog).getByText(CASCADE_WARNING)).toBeTruthy();
    expect(within(dialog).getByText(CASCADE_HINT)).toBeTruthy();

    const reason = within(dialog).getByLabelText("Reason (optional)");
    expect(reason.getAttribute("maxlength")).toBe("500");
    expect(within(dialog).getByText("0/500")).toBeTruthy();
    expect(
      within(dialog).getByText("Stored in the activity log. Up to 500 characters.")
    ).toBeTruthy();

    fireEvent.change(reason, { target: { value: "Repeated spam." } });
    expect(within(dialog).getByText("14/500")).toBeTruthy();

    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(mocks.suspendAdminUser).not.toHaveBeenCalled();
    expect(within(pageHeader()).getByRole("button", { name: "Suspend user" })).toBeTruthy();
  });

  it("sends the trimmed reason, replaces the user with the response and shows the cascade counts", async () => {
    await renderLoaded();
    const updated = makeUser({ suspended_at: "2026-12-27T09:30:00+00:00" });
    mocks.suspendAdminUser.mockResolvedValue({
      user: updated,
      cascade: { reports_about_resolved: 2, reports_filed_resolved: 1 },
    });

    fireEvent.click(within(pageHeader()).getByRole("button", { name: "Suspend user" }));
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.change(within(dialog).getByLabelText("Reason (optional)"), {
      target: { value: "  Repeated spam listings.  " },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Suspend user" }));

    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(mocks.suspendAdminUser).toHaveBeenCalledTimes(1);
    expect(mocks.suspendAdminUser).toHaveBeenCalledWith(7, {
      reason: "Repeated spam listings.",
    });
    expect(mocks.getAdminUser).toHaveBeenCalledTimes(1);

    expect(screen.getByRole("status").textContent).toBe(
      "User suspended. 2 reports about this user were resolved. 1 report they filed was resolved."
    );

    const account = within(panelByHeading("Account"));
    expect(account.getByText("Suspended")).toBeTruthy();
    expect(
      account.getByText(`Suspended since ${formatDateTime(updated.suspended_at)}`)
    ).toBeTruthy();
    expect(within(pageHeader()).getByRole("button", { name: "Unsuspend user" })).toBeTruthy();
    expect(within(pageHeader()).queryByRole("button", { name: "Suspend user" })).toBeNull();
  });

  it("uses singular cascade copy for one report each", async () => {
    await renderLoaded();
    mocks.suspendAdminUser.mockResolvedValue({
      user: makeUser({ suspended_at: "2026-12-27T09:30:00+00:00" }),
      cascade: { reports_about_resolved: 1, reports_filed_resolved: 1 },
    });

    fireEvent.click(within(pageHeader()).getByRole("button", { name: "Suspend user" }));
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Suspend user" }));

    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(screen.getByRole("status").textContent).toBe(
      "User suspended. 1 report about this user was resolved. 1 report they filed was resolved."
    );
  });

  it("omits a blank reason and shows the busy state while the request is in flight", async () => {
    await renderLoaded();
    const pending = deferred();
    mocks.suspendAdminUser.mockReturnValue(pending.promise);

    fireEvent.click(within(pageHeader()).getByRole("button", { name: "Suspend user" }));
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.change(within(dialog).getByLabelText("Reason (optional)"), {
      target: { value: "   " },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Suspend user" }));

    const busy = await within(dialog).findByRole("button", { name: "Suspending…" });
    expect(busy.disabled).toBe(true);
    expect(within(dialog).getByRole("button", { name: "Cancel" }).disabled).toBe(true);
    expect(mocks.suspendAdminUser).toHaveBeenCalledTimes(1);
    expect(mocks.suspendAdminUser).toHaveBeenCalledWith(7, {});

    await act(async () => {
      pending.resolve({
        user: makeUser({ suspended_at: "2026-12-27T09:30:00+00:00" }),
        cascade: { reports_about_resolved: 0, reports_filed_resolved: 0 },
      });
    });
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(screen.getByRole("status").textContent).toBe(
      "User suspended. No open reports needed to be resolved."
    );
  });

  it("rejects a reason over 500 characters without calling the API", async () => {
    await renderLoaded();

    fireEvent.click(within(pageHeader()).getByRole("button", { name: "Suspend user" }));
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.change(within(dialog).getByLabelText("Reason (optional)"), {
      target: { value: "x".repeat(501) },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Suspend user" }));

    expect((await within(dialog).findByRole("alert")).textContent).toBe(
      "Keep the reason to 500 characters or fewer."
    );
    expect(mocks.suspendAdminUser).not.toHaveBeenCalled();
    expect(screen.getByRole("alertdialog")).toBeTruthy();
  });

  it("keeps the suspend dialog open on a generic error and lets the admin try again", async () => {
    await renderLoaded();
    mocks.suspendAdminUser.mockRejectedValueOnce(apiError(500, "Server error."));
    mocks.suspendAdminUser.mockResolvedValueOnce({
      user: makeUser({ suspended_at: "2026-12-27T09:30:00+00:00" }),
      cascade: { reports_about_resolved: 1, reports_filed_resolved: 0 },
    });

    fireEvent.click(within(pageHeader()).getByRole("button", { name: "Suspend user" }));
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Suspend user" }));

    expect((await within(dialog).findByRole("alert")).textContent).toBe("Server error.");
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    expect(mocks.getAdminUser).toHaveBeenCalledTimes(1);

    fireEvent.click(within(dialog).getByRole("button", { name: "Suspend user" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(mocks.suspendAdminUser).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("status").textContent).toBe(
      "User suspended. 1 report about this user was resolved."
    );
    expect(within(pageHeader()).getByRole("button", { name: "Unsuspend user" })).toBeTruthy();
  });

  it("falls back to the generic suspend error copy when the API gives no message", async () => {
    await renderLoaded();
    mocks.suspendAdminUser.mockRejectedValueOnce({ response: { status: 500, data: {} } });

    fireEvent.click(within(pageHeader()).getByRole("button", { name: "Suspend user" }));
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Suspend user" }));

    expect((await within(dialog).findByRole("alert")).textContent).toBe(
      "Couldn't suspend this user. Please try again."
    );
  });

  it("closes the dialog, shows the API message and refreshes the user on ALREADY_SUSPENDED", async () => {
    await renderLoaded();
    mocks.suspendAdminUser.mockRejectedValueOnce(
      apiError(409, "This user is already suspended.", "ALREADY_SUSPENDED")
    );
    mocks.getAdminUser.mockResolvedValueOnce(
      makeUser({ suspended_at: "2026-12-27T09:00:00+00:00" })
    );

    fireEvent.click(within(pageHeader()).getByRole("button", { name: "Suspend user" }));
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Suspend user" }));

    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(screen.getByRole("alert").textContent).toBe("This user is already suspended.");
    expect(mocks.getAdminUser).toHaveBeenCalledTimes(2);

    expect(
      await within(pageHeader()).findByRole("button", { name: "Unsuspend user" })
    ).toBeTruthy();
    await screen.findByRole("heading", { level: 2, name: "Account" });
    expect(within(panelByHeading("Account")).getByText("Suspended")).toBeTruthy();
  });

  it("shows the CANNOT_SUSPEND_SELF message inside the dialog and does not refresh", async () => {
    await renderLoaded();
    mocks.suspendAdminUser.mockRejectedValueOnce(
      apiError(422, "You can't suspend your own account.", "CANNOT_SUSPEND_SELF")
    );

    fireEvent.click(within(pageHeader()).getByRole("button", { name: "Suspend user" }));
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Suspend user" }));

    expect((await within(dialog).findByRole("alert")).textContent).toBe(
      "You can't suspend your own account."
    );
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    expect(mocks.getAdminUser).toHaveBeenCalledTimes(1);
  });

  it("confirms and calls unsuspend, then shows the active user and a notice", async () => {
    const suspendedUser = makeUser({ suspended_at: "2026-12-20T09:00:00+00:00" });
    await renderLoaded(suspendedUser);
    mocks.unsuspendAdminUser.mockResolvedValue(makeUser());

    fireEvent.click(within(pageHeader()).getByRole("button", { name: "Unsuspend user" }));
    let dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByRole("heading", { name: "Unsuspend Karim Ahmed?" })).toBeTruthy();
    expect(
      within(dialog).getByText(
        "They can log in and use their account again right away. Resolved reports stay as they are and open reports are not reopened."
      )
    ).toBeTruthy();
    expect(within(dialog).queryByRole("textbox")).toBeNull();

    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(mocks.unsuspendAdminUser).not.toHaveBeenCalled();

    fireEvent.click(within(pageHeader()).getByRole("button", { name: "Unsuspend user" }));
    dialog = await screen.findByRole("alertdialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Unsuspend user" }));

    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(mocks.unsuspendAdminUser).toHaveBeenCalledTimes(1);
    expect(mocks.unsuspendAdminUser).toHaveBeenCalledWith(7);
    expect(mocks.getAdminUser).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status").textContent).toBe("User unsuspended.");
    expect(within(pageHeader()).getByRole("button", { name: "Suspend user" })).toBeTruthy();
    expect(within(pageHeader()).queryByRole("button", { name: "Unsuspend user" })).toBeNull();
    const account = within(panelByHeading("Account"));
    expect(account.getByText("Active")).toBeTruthy();
    expect(account.queryByText("Suspended")).toBeNull();
    expect(account.queryByText(/Suspended since/)).toBeNull();
  });

  it("keeps the unsuspend dialog open on a generic error and refreshes on NOT_SUSPENDED", async () => {
    const suspendedUser = makeUser({ suspended_at: "2026-12-20T09:00:00+00:00" });
    await renderLoaded(suspendedUser);
    mocks.unsuspendAdminUser.mockRejectedValueOnce(apiError(500, "Server error."));
    mocks.unsuspendAdminUser.mockRejectedValueOnce(
      apiError(409, "This user is not suspended.", "NOT_SUSPENDED")
    );
    mocks.getAdminUser.mockResolvedValueOnce(makeUser());

    fireEvent.click(within(pageHeader()).getByRole("button", { name: "Unsuspend user" }));
    let dialog = await screen.findByRole("alertdialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Unsuspend user" }));

    expect((await within(dialog).findByRole("alert")).textContent).toBe("Server error.");
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    expect(mocks.getAdminUser).toHaveBeenCalledTimes(1);

    fireEvent.click(within(dialog).getByRole("button", { name: "Unsuspend user" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(screen.getByRole("alert").textContent).toBe("This user is not suspended.");
    expect(mocks.getAdminUser).toHaveBeenCalledTimes(2);

    expect(await within(pageHeader()).findByRole("button", { name: "Suspend user" })).toBeTruthy();
    await screen.findByRole("heading", { level: 2, name: "Account" });
    const account = within(panelByHeading("Account"));
    expect(account.getByText("Active")).toBeTruthy();
    expect(account.queryByText("Suspended")).toBeNull();
  });
});
