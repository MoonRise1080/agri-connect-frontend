import { useState } from "react";
import { AlertDialog } from "radix-ui";
import { AlertTriangle } from "lucide-react";
import { ADMIN_REASON_MAX } from "@/constants/admin";
import { useI18n } from "@/i18n/languageContext";
import { getErrorMessage } from "@/lib/apiClient";
import { CONTENT_CONFIG } from "../content";
import { fillTemplate, formatCount } from "../format";
import {
  ADMIN_DANGER_BUTTON,
  ADMIN_FOCUS_RING,
  ADMIN_HELPER_SIZE,
  ADMIN_HELPER_TEXT,
  ADMIN_SECONDARY_BUTTON,
} from "../ui";

/**
 * Delete confirmation for a produce listing, equipment listing or blog post (FE-9.6.2, UI20).
 * Radix AlertDialog mounted only while open: restates the item being deleted, the permanent
 * deletion warning (existing report snapshots stay), an optional reason (≤ ADMIN_REASON_MAX,
 * counter + trimmed-length check) and Cancel / Delete. The request body is `{ reason }` only
 * when the trimmed reason is non-empty, otherwise `{}`. Errors (including 404) keep the dialog
 * and the row: the API message (or the kind's fallback) shows in the dialog and Delete can be
 * tried again. On success `onDeleted(item)` removes the row and shows the notice.
 */
export default function ContentDeleteDialog({ kind, item, onClose, onDeleted }) {
  const { t } = useI18n();
  const config = CONTENT_CONFIG[kind];
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const trimmedReason = reason.trim();

  const confirm = async (event) => {
    event.preventDefault(); // keep the dialog open until the request finishes
    if (busy) return;
    if (trimmedReason.length > ADMIN_REASON_MAX) {
      setFormError(
        fillTemplate(t("admin.content.delete.reasonTooLong"), {
          max: formatCount(ADMIN_REASON_MAX),
        })
      );
      return;
    }
    setFormError("");
    setError("");
    setBusy(true);
    try {
      const payload = trimmedReason ? { reason: trimmedReason } : {};
      await config.deleteItem(item.id, payload);
      onDeleted(item);
    } catch (err) {
      setError(getErrorMessage(err, t(config.deleteErrorKey)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AlertDialog.Root
      open
      onOpenChange={(next) => {
        if (next || busy) return;
        onClose();
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <AlertDialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[calc(100vh-2rem)] w-[90vw] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-gray-200 bg-surface p-6 shadow-lg focus:outline-none">
          <AlertDialog.Title className="font-display text-xl font-semibold leading-snug tracking-[-0.01em] text-gray-900">
            {t(config.deleteTitleKey)}
          </AlertDialog.Title>
          <AlertDialog.Description asChild>
            <div className="mt-3 space-y-3 text-sm leading-6 text-gray-700">
              <p>
                {fillTemplate(t("admin.content.delete.intro"), { item: t(config.itemKey) })}
              </p>
              <div className="rounded-xl bg-gray-50 p-4">
                <p className="break-words font-semibold leading-snug text-gray-900">
                  {item.title || "—"}
                </p>
                <p className={`mt-1 tabular-nums ${ADMIN_HELPER_TEXT}`}>#{item.id}</p>
              </div>
              <div className="flex items-start gap-2.5 rounded-xl bg-red-50 px-3.5 py-3 text-red-700">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold leading-5">
                    {t("admin.content.delete.warningTitle")}
                  </p>
                  <p className="mt-1 text-[13px] leading-5">
                    {t("admin.content.delete.warningText")}
                  </p>
                </div>
              </div>
            </div>
          </AlertDialog.Description>

          <div className="mt-4">
            <div className="flex items-baseline justify-between gap-3">
              <label
                htmlFor="content-delete-reason"
                className={`font-medium text-gray-700 ${ADMIN_HELPER_SIZE}`}
              >
                {t("admin.content.delete.reasonLabel")}
              </label>
              <span id="content-delete-reason-count" className={`tabular-nums ${ADMIN_HELPER_TEXT}`}>
                {reason.length}/{ADMIN_REASON_MAX}
              </span>
            </div>
            <textarea
              id="content-delete-reason"
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                if (formError) setFormError("");
              }}
              maxLength={ADMIN_REASON_MAX}
              rows={3}
              aria-describedby="content-delete-reason-hint content-delete-reason-count"
              placeholder={t(config.reasonPlaceholderKey)}
              className={`mt-1.5 block w-full resize-y rounded-xl border border-gray-200 bg-surface px-3 py-2.5 text-sm leading-6 text-gray-900 transition-colors placeholder:text-gray-500 hover:border-gray-300 ${ADMIN_FOCUS_RING}`}
            />
            <p id="content-delete-reason-hint" className={`mt-1 ${ADMIN_HELPER_TEXT}`}>
              {fillTemplate(t("admin.content.delete.reasonHint"), {
                max: formatCount(ADMIN_REASON_MAX),
              })}
            </p>
          </div>

          {formError && (
            <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {formError}
            </p>
          )}
          {error && (
            <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}

          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <AlertDialog.Cancel asChild>
              <button
                type="button"
                disabled={busy}
                className={`${ADMIN_SECONDARY_BUTTON} h-10 px-4`}
              >
                {t("admin.content.delete.cancel")}
              </button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <button
                type="button"
                onClick={confirm}
                disabled={busy}
                className={ADMIN_DANGER_BUTTON}
              >
                {busy ? t("admin.content.delete.deleting") : t("admin.content.delete.confirm")}
              </button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
