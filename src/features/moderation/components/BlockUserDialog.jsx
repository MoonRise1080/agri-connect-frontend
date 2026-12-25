import { useState } from "react";
import { AlertDialog } from "radix-ui";
import { getErrorMessage } from "@/lib/apiClient";
import { useI18n } from "@/i18n/languageContext";

/**
 * Confirming a block (FE-5.4 chat; FE-5.5 seller card and blog author; BL1): afterwards neither of
 * us can send messages, the chat history stays readable, blocked users' listings stay visible and
 * the block can be undone. `onBlock()` → promise; the dialog stays open with the error if the
 * request fails. Unblocking has no confirmation.
 */
export default function BlockUserDialog({ open, otherName, onBlock, onClose }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const confirm = async (event) => {
    event.preventDefault(); // stay open until the request finishes
    setBusy(true);
    setError("");
    try {
      await onBlock();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, t("messages.blockFailed")));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AlertDialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next && !busy) {
          setError("");
          onClose();
        }
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <AlertDialog.Content className="fixed left-1/2 top-1/2 z-50 w-[90vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl bg-surface p-6 shadow-lg focus:outline-none">
          <AlertDialog.Title className="text-lg font-semibold text-gray-900">
            {t("messages.blockTitle").replace("{name}", otherName)}
          </AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-sm text-gray-600">
            {t("messages.blockText")}
          </AlertDialog.Description>
          {error && (
            <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}
          <div className="mt-6 flex justify-end gap-3">
            <AlertDialog.Cancel asChild>
              <button
                type="button"
                disabled={busy}
                className="rounded-md px-4 py-2 font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-60"
              >
                {t("messages.cancel")}
              </button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <button
                type="button"
                onClick={confirm}
                disabled={busy}
                className="rounded-md bg-danger-600 px-4 py-2 font-medium text-white hover:bg-danger-700 disabled:opacity-60"
              >
                {busy ? t("messages.blocking") : t("messages.blockConfirm")}
              </button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
