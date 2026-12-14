import { Dialog } from "radix-ui";
import { LockKeyhole } from "lucide-react";

/**
 * Frame of the chat key dialogs (setup, PIN unlock, reset). Always open while mounted; Esc or
 * Cancel calls `onClose` (not while `busy`). Clicking outside does nothing, so a half-typed PIN
 * isn't lost by accident.
 */
export default function KeysDialog({ title, description, busy = false, onClose, children }) {
  return (
    <Dialog.Root
      open
      onOpenChange={(next) => {
        if (!next && !busy) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content
          onInteractOutside={(event) => event.preventDefault()}
          {...(description ? {} : { "aria-describedby": undefined })}
          className="fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl bg-surface p-6 shadow-lg focus:outline-none"
        >
          <div className="flex items-start gap-3">
            <span className="shrink-0 rounded-full bg-green-100 p-2 text-green-700" aria-hidden="true">
              <LockKeyhole className="h-5 w-5" />
            </span>
            <div>
              <Dialog.Title className="text-lg font-semibold text-gray-900">{title}</Dialog.Title>
              {description && <Dialog.Description className="mt-1 text-sm text-gray-600">{description}</Dialog.Description>}
            </div>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
