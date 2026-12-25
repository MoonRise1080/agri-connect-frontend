import { useEffect, useRef, useState } from "react";
import Button from "@/components/Button";
import LoginForm from "./LoginForm";

/**
 * Navbar "Log In" button and its small login box.
 *
 * The box is absolutely positioned against the nearest positioned ancestor,
 * which is the (sticky) navbar, so it sits right below the navbar and moves
 * with it. No wrapper element here on purpose: a positioned wrapper would
 * become the box's anchor instead of the navbar.
 *
 * Clicking anywhere outside the box (or pressing Esc) closes it.
 *
 * FE-7.7: optional `className` for the trigger button (passed to Button, so it replaces its
 * default classes) and optional `boxId` (default "login-popover") for the box id and the
 * trigger's aria-controls, so the desktop and mobile-menu instances don't duplicate ids.
 * From lg up the box's right edge lines up with the max-w-7xl content edge.
 */
export default function LoginPopover({ open, onOpenChange, label = "Log In", className, boxId = "login-popover" }) {
  const triggerRef = useRef(null);
  const boxRef = useRef(null);
  const [view, setView] = useState("login");

  // Each opening starts on the login form
  useEffect(() => {
    if (!open) setView("login");
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event) => {
      // The trigger toggles the box itself, so ignore clicks on it here
      if (boxRef.current?.contains(event.target)) return;
      if (triggerRef.current?.contains(event.target)) return;
      onOpenChange(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onOpenChange(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onOpenChange]);

  return (
    <>
      <Button
        ref={triggerRef}
        type="button"
        variant="outline"
        className={className}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={boxId}
        onClick={() => onOpenChange(!open)}
      >
        {label}
      </Button>

      {open && (
        <div
          ref={boxRef}
          id={boxId}
          role="dialog"
          aria-label={view === "forgot" ? "Reset your password" : "Log in"}
          className="absolute right-4 top-full z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] origin-top-right rounded-2xl border border-gray-200 bg-green-50 p-5 shadow-xl animate-pop-in motion-reduce:animate-none lg:right-[max(1rem,calc((100vw-80rem)/2+2rem))]"
        >
          <h2 className="mb-3 text-lg font-bold text-gray-800">
            {view === "forgot" ? "Reset your password" : "Welcome Back"}
          </h2>
          <LoginForm onSuccess={() => window.location.reload()} onViewChange={setView} />
        </div>
      )}
    </>
  );
}
