import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/authContext";
import AuthPromptDialog from "./AuthPromptDialog";
import { prefersReducedMotion } from "../reducedMotion";

/**
 * Route wrapper for logged-in-only pages that guests can still visit.
 * Guests see `skeleton` (a placeholder of the page) behind the guest login
 * dialog (AuthPromptDialog). Logging in or signing up reloads the page, which
 * then renders `children`. Closing the dialog (× or Esc) plays its exit
 * animation, then cross-fades to the home page.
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

function GuestAuthDialog({ reason }) {
  const navigate = useNavigate();
  const resolveUnmount = useRef(null);

  // Runs when the route has changed and this dialog is gone: the home page is in the DOM
  useEffect(() => () => resolveUnmount.current?.(), []);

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

  return <AuthPromptDialog reason={reason} onClose={goHome} />;
}
