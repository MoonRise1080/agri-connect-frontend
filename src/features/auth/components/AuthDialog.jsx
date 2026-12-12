import { useRef } from "react";
import { Dialog } from "radix-ui";
import { X } from "lucide-react";

/**
 * Shared look for the centred auth dialogs (SignupDialog, AuthGate).
 * Use inside a <Dialog.Root>:
 *
 *   <Dialog.Root>
 *     <AuthDialogLayer>
 *       <AuthDialogBox title="…">form</AuthDialogBox>
 *     </AuthDialogLayer>
 *   </Dialog.Root>
 *
 * The layer is the blurred background; the box rises in. Giving the box a new
 * `key` swaps its content with the rise animation while the blur stays put.
 */
// `closing` plays the exit animation while the dialog is still mounted
// (used by AuthGate, which waits for it before navigating away).
export function AuthDialogLayer({ closing = false, children }) {
  return (
    <Dialog.Portal>
      <Dialog.Overlay
        className={`fixed inset-0 z-50 bg-black/30 backdrop-blur-sm motion-reduce:animate-none ${
          closing ? "animate-overlay-out" : "animate-overlay-in"
        }`}
      />
      {children}
    </Dialog.Portal>
  );
}

export function AuthDialogBox({
  title,
  description,
  showDescription = false,
  // When true, clicking outside the box does nothing (only × or Esc close it)
  preventOutsideClose = false,
  closing = false,
  children,
}) {
  const contentRef = useRef(null);

  // Radix focuses the first button (the ×) on open, which highlights it.
  // Focus the box itself instead; Tab still reaches the × and the fields.
  const handleOpenAutoFocus = (event) => {
    event.preventDefault();
    contentRef.current?.focus();
  };

  return (
    <Dialog.Content
      ref={contentRef}
      onOpenAutoFocus={handleOpenAutoFocus}
      onInteractOutside={preventOutsideClose ? (event) => event.preventDefault() : undefined}
      className={`fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[90vw] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-green-50 p-6 pt-12 shadow-lg focus:outline-none motion-reduce:animate-none ${
        closing ? "animate-sink-out pointer-events-none" : "animate-rise-in"
      }`}
    >
      <Dialog.Close asChild>
        <button
          type="button"
          aria-label="Close"
          className="absolute left-4 top-4 rounded-full p-1 text-gray-500 hover:bg-gray-200 hover:text-gray-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500"
        >
          <X className="h-5 w-5" />
        </button>
      </Dialog.Close>

      <Dialog.Title className="text-center text-2xl font-bold text-gray-800">{title}</Dialog.Title>
      <Dialog.Description
        className={showDescription ? "mt-1 text-center text-sm text-gray-600" : "sr-only"}
      >
        {description}
      </Dialog.Description>

      <div className="mt-6">{children}</div>
    </Dialog.Content>
  );
}

/** "Don't have an account? Sign Up" style line under a form */
export function AuthSwitchLine({ text, action, onClick }) {
  return (
    <p className="mt-4 text-center text-sm text-gray-600">
      {text}{" "}
      <button
        type="button"
        onClick={onClick}
        className="font-semibold text-green-700 hover:underline"
      >
        {action}
      </button>
    </p>
  );
}
