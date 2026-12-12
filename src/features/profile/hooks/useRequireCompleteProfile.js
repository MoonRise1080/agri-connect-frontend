import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/authContext";
import { useAuthPrompt } from "@/features/auth/authPromptContext";

/** `/profile/complete?redirect=<path>` (also used by the API client's PROFILE_INCOMPLETE handler). */
export function completeProfilePath(returnTo) {
  return `/profile/complete?redirect=${encodeURIComponent(returnTo)}`;
}

/**
 * `guard(action, { guestReason })` runs the action only for a logged-in user with a complete profile.
 * Guests: with `guestReason`, the guest login dialog opens over the page (like AI Consultation);
 * without it, they go to /login and come back. An incomplete profile goes to the completion
 * page and comes back (decision FQ1).
 */
export default function useRequireCompleteProfile() {
  const { isAuthenticated, isProfileComplete, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { openAuthPrompt } = useAuthPrompt();

  return useCallback(
    (action, { guestReason } = {}) => {
      if (loading) return;
      const here = location.pathname + location.search;
      if (!isAuthenticated) {
        if (guestReason) openAuthPrompt(guestReason);
        else navigate(`/login?redirect=${encodeURIComponent(here)}`);
      } else if (!isProfileComplete) {
        navigate(completeProfilePath(here));
      } else {
        action();
      }
    },
    [isAuthenticated, isProfileComplete, loading, navigate, location.pathname, location.search, openAuthPrompt]
  );
}
