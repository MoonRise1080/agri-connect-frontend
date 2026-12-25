import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import LanguageProvider from "@/i18n/LanguageProvider";
import BlockedUsersSection from "@/features/moderation/components/BlockedUsersSection";
import { getBlockedUsers, unblockUser } from "@/features/moderation/api";
import { BLOCKED_USERS_PAGE_SIZE } from "@/constants/moderation";

vi.mock("@/features/moderation/api", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, getBlockedUsers: vi.fn(), unblockUser: vi.fn() };
});

const karim = {
  id: 7,
  name: "Karim",
  avatar_url: null,
  district: "Dhaka",
  member_since: "2025-01-15",
  blocked_at: "2026-12-24T10:00:00.000Z",
};
const salma = {
  id: 9,
  name: "Salma",
  avatar_url: "https://example.test/salma.jpg",
  district: "Khulna",
  member_since: "2025-02-01",
  blocked_at: "2026-12-20T10:00:00.000Z",
};

const page = (data, current = 1, last = 1) => ({
  data,
  pagination: { current_page: current, last_page: last, total: data.length },
});

function view() {
  return (
    <LanguageProvider>
      <BlockedUsersSection />
    </LanguageProvider>
  );
}

describe("FE-5.5 BlockedUsersSection (profile / settings)", () => {
  beforeEach(() => {
    getBlockedUsers.mockReset();
    unblockUser.mockReset();
    unblockUser.mockResolvedValue(false);
  });

  it("loads the first page with the shared page size and shows public info, blocked date and Unblock", async () => {
    getBlockedUsers.mockResolvedValue(page([karim, salma]));
    render(view());

    expect(await screen.findByText("Karim")).toBeTruthy();
    expect(getBlockedUsers).toHaveBeenCalledWith({ page: 1, perPage: BLOCKED_USERS_PAGE_SIZE });
    expect(screen.getByRole("heading", { name: "Blocked users" })).toBeTruthy();
    expect(screen.getByText("Dhaka")).toBeTruthy();
    expect(screen.getByText("Blocked on 24 December 2026")).toBeTruthy();
    expect(screen.getByText("Salma")).toBeTruthy();
    expect(screen.getByText("Khulna")).toBeTruthy();
    expect(screen.getByText("Blocked on 20 December 2026")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "Unblock" })).toHaveLength(2);
    expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
    expect(screen.queryByText("You haven't blocked anyone.")).toBeNull();
  });

  it("shows the empty state when I haven't blocked anyone", async () => {
    getBlockedUsers.mockResolvedValue(page([]));
    render(view());

    expect(await screen.findByText("You haven't blocked anyone.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Unblock" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
  });

  it("appends the next page when Show more is pressed, and hides it on the last page", async () => {
    getBlockedUsers
      .mockResolvedValueOnce(page([karim], 1, 2))
      .mockResolvedValueOnce(page([salma], 2, 2));
    render(view());

    fireEvent.click(await screen.findByRole("button", { name: "Show more" }));

    expect(await screen.findByText("Salma")).toBeTruthy();
    expect(getBlockedUsers).toHaveBeenLastCalledWith({ page: 2, perPage: BLOCKED_USERS_PAGE_SIZE });
    expect(screen.getByText("Karim")).toBeTruthy();
    const names = screen.getAllByRole("listitem").map((item) => item.querySelector("p").textContent);
    expect(names).toEqual(["Karim", "Salma"]);
    expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
  });

  it("shows an error with Try again when the first page fails to load", async () => {
    getBlockedUsers.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(page([karim]));
    render(view());

    expect(await screen.findByRole("alert")).toHaveProperty("textContent", "Couldn't load your blocked users.");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Karim")).toBeTruthy();
    expect(getBlockedUsers).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("keeps the loaded rows, shows an alert and keeps Show more when loading the next page fails", async () => {
    getBlockedUsers
      .mockResolvedValueOnce(page([karim], 1, 2))
      .mockRejectedValueOnce(new Error("offline"));
    render(view());

    fireEvent.click(await screen.findByRole("button", { name: "Show more" }));

    expect(await screen.findByRole("alert")).toHaveProperty("textContent", "Couldn't load your blocked users.");
    expect(screen.getByText("Karim")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Show more" }).disabled).toBe(false);
  });

  it("unblocks a user from their row: disables the row while waiting, then removes the row", async () => {
    let finish;
    unblockUser.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    getBlockedUsers.mockResolvedValue(page([karim, salma]));
    render(view());

    const row = (await screen.findByText("Karim")).closest("li");
    const button = within(row).getByRole("button", { name: "Unblock" });
    fireEvent.click(button);

    expect(unblockUser).toHaveBeenCalledWith(7);
    expect(button.disabled).toBe(true);
    await act(async () => finish(false));
    await waitFor(() => expect(screen.queryByText("Karim")).toBeNull());
    expect(screen.getByText("Salma")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("keeps the row and shows an alert when unblocking fails", async () => {
    unblockUser.mockRejectedValueOnce({ response: { data: { error: "Couldn't unblock this user. Please try again." } } });
    getBlockedUsers.mockResolvedValue(page([karim]));
    render(view());

    fireEvent.click(await screen.findByRole("button", { name: "Unblock" }));

    expect(await screen.findByRole("alert")).toHaveProperty("textContent", "Couldn't unblock this user. Please try again.");
    expect(screen.getByText("Karim")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Unblock" }).disabled).toBe(false);
  });

  it("shows the empty state after unblocking everyone on the only page", async () => {
    getBlockedUsers.mockResolvedValue(page([karim]));
    render(view());

    fireEvent.click(await screen.findByRole("button", { name: "Unblock" }));

    expect(await screen.findByText("You haven't blocked anyone.")).toBeTruthy();
    expect(screen.queryByText("Karim")).toBeNull();
  });
});
