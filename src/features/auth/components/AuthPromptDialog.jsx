import { useEffect, useRef, useState } from "react";
import { Dialog } from "radix-ui";
import LoginForm from "./LoginForm";
import SignupForm from "./SignupForm";
import { AuthDialogLayer, AuthDialogBox, AuthSwitchLine } from "./AuthDialog";
import { prefersReducedMotion } from "../reducedMotion";

// Length of the dialog's exit animation (animate-overlay-out / animate-sink-out in index.css)
const EXIT_MS = 300;

/**
 * The guest login dialog: blurred background, login box rising in, a switch to
 * sign up (and back), and "Forgot Password?" in place. Logging in or signing up
 * reloads the page. × or Esc plays the exit animation (blur clears, box sinks),
 * then calls `onClose`. Clicking outside the box does nothing.
 *
 * Used by AuthGate (AI Consultation: onClose goes home) and AuthPromptProvider
 * (List produce / List equipment: onClose just removes the dialog).
 */
export default function AuthPromptDialog({ reason, onClose }) {
  const [mode, setMode] = useState("login");
  // "login" or "forgot" (the reset-link step inside the login box, FE-1.4)
  const [loginView, setLoginView] = useState("login");
  const [closing, setClosing] = useState(false);
  const exitTimer = useRef(null);
  const reload = () => window.location.reload();

  useEffect(() => () => clearTimeout(exitTimer.current), []);

  const handleOpenChange = (open) => {
    if (open || closing) return;
    setClosing(true);
    exitTimer.current = setTimeout(onClose, prefersReducedMotion() ? 0 : EXIT_MS);
  };

  return (
    <Dialog.Root open onOpenChange={handleOpenChange}>
      <AuthDialogLayer closing={closing}>
        {mode === "login" ? (
          <AuthDialogBox
            key="login"
            title={loginView === "forgot" ? "Reset your password" : "Welcome Back"}
            description={reason ?? "Log in to continue."}
            showDescription={Boolean(reason)}
            preventOutsideClose
            closing={closing}
          >
            <LoginForm onSuccess={reload} onViewChange={setLoginView} />
            {loginView === "login" && (
              <AuthSwitchLine text="Don’t have an account?" action="Sign Up" onClick={() => setMode("signup")} />
            )}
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
            <AuthSwitchLine text="Already have an account?" action="Log In" onClick={() => setMode("login")} />
          </AuthDialogBox>
        )}
      </AuthDialogLayer>
    </Dialog.Root>
  );
}
