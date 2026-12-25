import { useState } from "react";
import { Ban, CircleCheck } from "lucide-react";
import { getErrorMessage } from "@/lib/apiClient";
import { useI18n } from "@/i18n/languageContext";
import BlockUserDialog from "./BlockUserDialog";

/**
 * Quiet "Block user" / "Unblock user" text button (FE-5.5) for the seller card on listing details
 * and the blog author. `blocked` comes from useBlockUser (or the server's blocked_by_me).
 * `onBlock` / `onUnblock` are async and reject on failure. Blocking asks first in the shared
 * BlockUserDialog; unblocking is immediate, with any error shown under the button.
 */
export default function BlockUserButton({ name, blocked = false, onBlock, onUnblock, className = "" }) {
  const { t } = useI18n();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const unblock = async () => {
    setBusy(true);
    setError("");
    try {
      await onUnblock?.();
    } catch (err) {
      setError(getErrorMessage(err, t("moderation.unblockFailed")));
    } finally {
      setBusy(false);
    }
  };

  const buttonClass = `inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500/40 disabled:opacity-60 ${className}`;

  return (
    <>
      <div className="inline-flex flex-col items-end gap-1">
        {blocked ? (
          <button type="button" onClick={unblock} disabled={busy} className={buttonClass}>
            <CircleCheck className="h-4 w-4" aria-hidden="true" />
            {t("messages.unblockUser")}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setError("");
              setConfirmOpen(true);
            }}
            disabled={busy}
            className={buttonClass}
          >
            <Ban className="h-4 w-4" aria-hidden="true" />
            {t("messages.blockUser")}
          </button>
        )}
        {error && (
          <p role="alert" className="max-w-xs text-right text-xs text-red-700">
            {error}
          </p>
        )}
      </div>

      {!blocked && (
        <BlockUserDialog
          open={confirmOpen}
          otherName={name}
          onBlock={onBlock}
          onClose={() => setConfirmOpen(false)}
        />
      )}
    </>
  );
}
