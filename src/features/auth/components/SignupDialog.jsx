import { Dialog } from "radix-ui";
import SignupForm from "./SignupForm";
import { AuthDialogLayer, AuthDialogBox } from "./AuthDialog";

/**
 * "Join AgriConnect" popup. Opens over the current page with a blurred
 * background. After signing up, the user is logged in and the current page
 * reloads, so the user stays where they were.
 */
export default function SignupDialog({ children }) {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>{children}</Dialog.Trigger>
      <AuthDialogLayer>
        <AuthDialogBox
          title="Create an Account"
          description="Sign up with your name, email and password."
        >
          <SignupForm onSuccess={() => window.location.reload()} />
        </AuthDialogBox>
      </AuthDialogLayer>
    </Dialog.Root>
  );
}
