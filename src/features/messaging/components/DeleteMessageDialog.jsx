import { useState } from "react";
import { AlertDialog } from "radix-ui";
import { getErrorMessage } from "@/lib/apiClient";
import { useI18n } from "@/i18n/languageContext";
import { canDeleteForEveryone } from "../threadLayout";

/**
 * Deleting a message (FE-3.5.4; E6): "Delete for me" (any message, any time) and "Delete for
 * everyone" (my own, within 60 minutes). `message` set = open. `onDelete(scope)` → promise.
 * The dialog stays open with the error if deleting fails.
 */
export default function DeleteMessageDialog({ message, onDelete, onClose }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState("");
  const everyone = message ? canDeleteForEveryone(message) : false;

  const run = async (scope) => {
    setBusy(scope);
    setError("");
    try {
      await onDelete(scope);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, t("messages.deleteFailed")));
    } finally {
      setBusy(null);
    }
  };

  const button = "w-full rounded-md px-4 py-2.5 font-medium disabled:opacity-60";
  return (
    <AlertDialog.Root
      open={Boolean(message)}
      onOpenChange={(open) => {
        if (!open && !busy) {
          setError("");
          onClose();
        }
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <AlertDialog.Content className="fixed left-1/2 top-1/2 z-50 w-[90vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl bg-surface p-6 shadow-lg focus:outline-none">
          <AlertDialog.Title className="text-lg font-semibold text-gray-900">{t("messages.deleteTitle")}</AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-sm text-gray-600">
            {t(everyone ? "messages.deleteTextEveryone" : "messages.deleteTextMe")}
          </AlertDialog.Description>
          {error && (
            <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}
          <div className="mt-6 flex flex-col gap-2">
            {everyone && (
              <button
                type="button"
                onClick={() => run("everyone")}
                disabled={Boolean(busy)}
                className={`${button} bg-danger-600 text-white hover:bg-danger-700`}
              >
                {busy === "everyone" ? t("messages.deleting") : t("messages.deleteForEveryone")}
              </button>
            )}
            <button
              type="button"
              onClick={() => run("me")}
              disabled={Boolean(busy)}
              className={`${button} text-red-700 ring-2 ring-inset ring-red-200 hover:bg-red-50`}
            >
              {busy === "me" ? t("messages.deleting") : t("messages.deleteForMe")}
            </button>
            <AlertDialog.Cancel asChild>
              <button type="button" disabled={Boolean(busy)} className={`${button} text-gray-700 hover:bg-gray-100`}>
                {t("messages.cancel")}
              </button>
            </AlertDialog.Cancel>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
