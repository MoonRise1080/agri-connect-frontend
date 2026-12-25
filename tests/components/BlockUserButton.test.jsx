import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import LanguageProvider from "@/i18n/LanguageProvider";
import BlockUserButton from "@/features/moderation/components/BlockUserButton";

function ui(props = {}) {
  return (
    <LanguageProvider>
      <BlockUserButton
        name="Karim"
        blocked={false}
        onBlock={vi.fn(async () => true)}
        onUnblock={vi.fn(async () => false)}
        {...props}
      />
    </LanguageProvider>
  );
}

describe("FE-5.5 BlockUserButton (shared by the seller card and blog author)", () => {
  it("shows Block user with a Ban icon and asks for confirmation before calling onBlock", async () => {
    const onBlock = vi.fn(async () => true);
    const onUnblock = vi.fn();
    render(ui({ onBlock, onUnblock }));

    const trigger = screen.getByRole("button", { name: "Block user" });
    expect(trigger.querySelector(".lucide-ban")).toBeTruthy();
    expect(screen.queryByRole("alertdialog")).toBeNull();

    fireEvent.click(trigger);
    let dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText("Block Karim?")).toBeTruthy();
    expect(
      within(dialog).getByText(
        "You won't be able to message each other. Your chat history stays readable, and you can unblock them at any time."
      )
    ).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(onBlock).not.toHaveBeenCalled();

    fireEvent.click(trigger);
    dialog = await screen.findByRole("alertdialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Block user" }));
    await waitFor(() => expect(onBlock).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(onUnblock).not.toHaveBeenCalled();
  });

  it("keeps the confirmation dialog open with the error when blocking fails", async () => {
    const onBlock = vi.fn(async () => {
      throw { response: { data: { error: "Couldn't block this user." } } };
    });
    render(ui({ onBlock }));

    fireEvent.click(screen.getByRole("button", { name: "Block user" }));
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Block user" }));

    expect(await within(dialog).findByRole("alert")).toHaveProperty("textContent", "Couldn't block this user.");
    expect(screen.getByRole("alertdialog")).toBeTruthy();
  });

  it("shows Unblock user with a CircleCheck icon when blocked and unblocks at once without a dialog", async () => {
    const onBlock = vi.fn();
    const onUnblock = vi.fn(async () => false);
    render(ui({ blocked: true, onBlock, onUnblock }));

    const trigger = screen.getByRole("button", { name: "Unblock user" });
    expect(trigger.querySelector(".lucide-circle-check")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Block user" })).toBeNull();

    fireEvent.click(trigger);
    await waitFor(() => expect(onUnblock).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(onBlock).not.toHaveBeenCalled();
  });

  it("shows an inline error under the button when unblocking fails and stays in the blocked state", async () => {
    const onUnblock = vi.fn(async () => {
      throw { response: { data: { error: "Couldn't unblock this user." } } };
    });
    render(ui({ blocked: true, onUnblock }));

    fireEvent.click(screen.getByRole("button", { name: "Unblock user" }));

    expect(await screen.findByRole("alert")).toHaveProperty("textContent", "Couldn't unblock this user.");
    expect(screen.getByRole("button", { name: "Unblock user" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Unblock user" }).disabled).toBe(false);
    expect(screen.queryByRole("button", { name: "Block user" })).toBeNull();
  });
});
