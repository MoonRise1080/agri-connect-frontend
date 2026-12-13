import { useState } from "react";
import { AlertDialog } from "radix-ui";
import { Trash2 } from "lucide-react";
import { getErrorMessage } from "@/lib/apiClient";
import { useI18n } from "@/i18n/languageContext";

/**
 * Owner's "Delete" button with a confirmation dialog (FE-2.2.3 / 2.3.3).
 * `onDelete()` → promise (the feature's api call); `onDeleted()` runs after it succeeds.
 * The dialog stays open with the error if deleting fails.
 */
export default function DeleteListingDialog({ title, onDelete, onDeleted }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const confirm = async (event) => {
    event.preventDefault(); // keep the dialog open until the request finishes
    setDeleting(true);
    setError("");
    try {
      await onDelete();
      setOpen(false);
      onDeleted?.();
    } catch (err) {
      setError(getErrorMessage(err, t("listing.deleteFailed")));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AlertDialog.Root
      open={open}
      onOpenChange={(next) => {
        if (deleting) return;
        setOpen(next);
        setError("");
      }}
    >
      <AlertDialog.Trigger asChild>
        <button
          type="button"
          className="flex flex-1 items-center justify-center gap-2 rounded-md px-4 py-2.5 font-medium text-red-700 ring-2 ring-inset ring-red-200 transition-colors hover:bg-red-50"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          {t("listing.delete")}
        </button>
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <AlertDialog.Content className="fixed left-1/2 top-1/2 z-50 w-[90vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl bg-surface p-6 shadow-lg focus:outline-none">
          <AlertDialog.Title className="text-lg font-semibold text-gray-900">
            {t("listing.deleteTitle").replace("{title}", title)}
          </AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-sm text-gray-600">
            {t("listing.deleteText")}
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
                disabled={deleting}
                className="rounded-md px-4 py-2 font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-60"
              >
                {t("listing.cancel")}
              </button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <button
                type="button"
                onClick={confirm}
                disabled={deleting}
                className="rounded-md bg-danger-600 px-4 py-2 font-medium text-white hover:bg-danger-700 disabled:opacity-60"
              >
                {deleting ? t("listing.deleting") : t("listing.deleteConfirm")}
              </button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
