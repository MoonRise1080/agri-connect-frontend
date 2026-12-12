import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Dialog } from "radix-ui";
import { useAuth } from "@/context/authContext";
import LoginForm from "./LoginForm";
import SignupForm from "./SignupForm";
import { AuthDialogLayer, AuthDialogBox, AuthSwitchLine } from "./AuthDialog";

/**
 * Route wrapper for logged-in-only pages that guests can still visit.
 * Guests see `skeleton` (a placeholder of the page) behind a blurred login
 * dialog, which can switch to sign up. Logging in or signing up reloads the
 * page, which then renders `children`. Closing the dialog (× or Esc) plays an
 * exit animation, then cross-fades to the home page.
 *
 * Unlike RequireAuth, there is no redirect to /login.
 */
export default function AuthGate({ skeleton, reason, children }) {
  const { isAuthenticated, loading } = useAuth();

  if (isAuthenticated) return children;

  return (
    <>
      {skeleton}
      {/* While an existing token is being checked, show only the skeleton */}
      {!loading && <GuestAuthDialog reason={reason} />}
    </>
  );
}

// Length of the dialog's exit animation (animate-overlay-out / animate-sink-out in index.css)
const EXIT_MS = 300;

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function GuestAuthDialog({ reason }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [closing, setClosing] = useState(false);
  const exitTimer = useRef(null);
  const resolveUnmount = useRef(null);
  const reload = () => window.location.reload();

  // Runs when the route has changed and this dialog is gone: the home page is in the DOM
  useEffect(
    () => () => {
      clearTimeout(exitTimer.current);
      resolveUnmount.current?.();
    },
    []
  );

  // Cross-fade from the skeleton to the home page where the browser supports it.
  // BrowserRouter applies navigations inside React.startTransition, so the
  // update isn't synchronous; the view transition waits until this dialog has
  // unmounted (with a 1s safety limit) before capturing the new page.
  const goHome = () => {
    const go = () => navigate("/", { replace: true });
    if (typeof document.startViewTransition !== "function" || prefersReducedMotion()) {
      go();
      return;
    }
    document.startViewTransition(
      () =>
        new Promise((resolve) => {
          resolveUnmount.current = resolve;
          setTimeout(resolve, 1000);
          go();
        })
    );
  };

  // × or Esc: play the exit animation (blur clears, box sinks), then go home
  const handleOpenChange = (open) => {
    if (open || closing) return;
    setClosing(true);
    exitTimer.current = setTimeout(goHome, prefersReducedMotion() ? 0 : EXIT_MS);
  };

  return (
    <Dialog.Root open onOpenChange={handleOpenChange}>
      <AuthDialogLayer closing={closing}>
        {mode === "login" ? (
          <AuthDialogBox
            key="login"
            title="Welcome Back"
            description={reason ?? "Log in to continue."}
            showDescription={Boolean(reason)}
            preventOutsideClose
            closing={closing}
          >
            <LoginForm onSuccess={reload} />
            <AuthSwitchLine
              text="Don’t have an account?"
              action="Sign Up"
              onClick={() => setMode("signup")}
            />
          </AuthDialogBox>
        ) : (
          <AuthDialogBox
            key="signup"
            title="Create an Account"
            description={reason ?? "Sign up to continue."}
            showDescription={Boolean(reason)}
            preventOutsideClose
            closing={closing}
          >
            <SignupForm onSuccess={reload} />
            <AuthSwitchLine
              text="Already have an account?"
              action="Log In"
              onClick={() => setMode("login")}
            />
          </AuthDialogBox>
        )}
      </AuthDialogLayer>
    </Dialog.Root>
  );
}
