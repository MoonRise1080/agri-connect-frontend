import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import LoginPopover from "@/features/auth/components/LoginPopover";

// FE-7.7 (plan §3.7 / UI3): optional trigger className + boxId, content-edge alignment.
vi.mock("@/features/auth/components/LoginForm", () => ({
  default: () => <div data-testid="login-form" />,
}));

describe("FE-7.7 LoginPopover", () => {
  it("keeps the default outline trigger and login-popover box when no new props are given", () => {
    render(<LoginPopover open={false} onOpenChange={vi.fn()} />);
    const trigger = screen.getByRole("button", { name: "Log In" });
    expect(trigger.getAttribute("aria-controls")).toBe("login-popover");
    expect(trigger.className).toContain("ring-green-600");
    expect(trigger.className).toContain("bg-surface");
  });

  it("takes a className for the trigger and a boxId so two instances don't duplicate ids", () => {
    const { rerender } = render(
      <LoginPopover open onOpenChange={vi.fn()} boxId="mobile-login-popover" className="w-full h-11 rounded-xl" />
    );
    const trigger = screen.getByRole("button", { name: "Log In" });
    expect(trigger.className).toBe("w-full h-11 rounded-xl");
    expect(trigger.getAttribute("aria-controls")).toBe("mobile-login-popover");
    expect(trigger.getAttribute("aria-expanded")).toBe("true");

    let dialog = screen.getByRole("dialog", { name: "Log in" });
    expect(dialog.id).toBe("mobile-login-popover");
    expect(document.getElementById("login-popover")).toBeNull();
    expect(screen.getByTestId("login-form")).toBeTruthy();

    rerender(<LoginPopover open onOpenChange={vi.fn()} />);
    dialog = screen.getByRole("dialog", { name: "Log in" });
    expect(dialog.id).toBe("login-popover");
    expect(screen.getByRole("button", { name: "Log In" }).getAttribute("aria-controls")).toBe("login-popover");
  });

  it("aligns the box to the content edge from lg up and keeps right-4 below", () => {
    render(<LoginPopover open onOpenChange={vi.fn()} />);
    const dialog = screen.getByRole("dialog", { name: "Log in" });
    for (const cls of [
      "absolute",
      "right-4",
      "lg:right-[max(1rem,calc((100vw-80rem)/2+2rem))]",
      "top-full",
      "z-50",
      "mt-2",
      "w-80",
      "max-w-[calc(100vw-2rem)]",
      "origin-top-right",
      "rounded-2xl",
      "bg-green-50",
      "shadow-xl",
      "animate-pop-in",
      "motion-reduce:animate-none",
    ]) {
      expect(dialog.className, cls).toContain(cls);
    }
  });

  it("clicking the trigger calls onOpenChange; Escape closes and refocuses the trigger", () => {
    const onOpenChange = vi.fn();
    render(<LoginPopover open onOpenChange={onOpenChange} />);
    const trigger = screen.getByRole("button", { name: "Log In" });

    fireEvent.click(trigger);
    expect(onOpenChange).toHaveBeenLastCalledWith(false);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(document.activeElement).toBe(trigger);
  });
});
