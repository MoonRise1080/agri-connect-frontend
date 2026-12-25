import { useEffect, useState } from "react";
import { Dialog } from "radix-ui";
import { CheckCircle2, Flag, ShieldAlert } from "lucide-react";
import { getErrorMessage } from "@/lib/apiClient";
import { useI18n } from "@/i18n/languageContext";
import { MODERATION_ERRORS, REPORT_DETAILS_MAX, REPORT_REASONS } from "@/constants/moderation";
import { moderationErrorCode, submitReport } from "../api";

const TITLES = {
  message: "moderation.reportMessage",
  produce: "moderation.reportListing",
  equipment: "moderation.reportListing",
  blog: "moderation.reportPost",
};

/**
 * The one report dialog for messages, listings and blog posts (FE-5.1; plan §3.6).
 * `reportableType`: "message" | "produce" | "equipment" | "blog", `reportableId`: that item's id.
 * `messageText`: the reporter browser's decrypted text for message reports (listings and blogs
 * never send content; the server takes a snapshot).
 * `privacyNote`: the mandatory note for message reports (FE-5.2), shown above the form.
 * `onReported({ id, status })` runs after a 201; `onClose()` closes the dialog (not while busy).
 * The dialog never shows the AI verdict or the admin decision. A 409 ALREADY_REPORTED is shown
 * as an "already reported" outcome instead of an error.
 */
export default function ReportDialog({
  open,
  reportableType,
  reportableId,
  messageText,
  privacyNote,
  onClose,
  onReported,
}) {
  const { t } = useI18n();
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState(null); // null | "submitted" | "already"

  // Each opening starts with a fresh form (and so does a different target).
  useEffect(() => {
    if (!open) return;
    setReason("");
    setDetails("");
    setError("");
    setBusy(false);
    setOutcome(null);
  }, [open, reportableType, reportableId]);

  const close = () => {
    if (!busy) onClose?.();
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!reason) {
      setError(t("moderation.chooseReason"));
      return;
    }

    setBusy(true);
    setError("");
    let result;
    let reported = false;
    try {
      const body = {
        reportable_type: reportableType,
        reportable_id: reportableId,
        reason,
      };
      const trimmed = details.trim();
      if (trimmed) body.details = trimmed;
      if (reportableType === "message" && messageText !== undefined) {
        body.message_text = messageText;
      }

      result = await submitReport(body);
      reported = true;
      setOutcome("submitted");
    } catch (err) {
      if (moderationErrorCode(err) === MODERATION_ERRORS.ALREADY_REPORTED) {
        setOutcome("already");
      } else {
        setError(getErrorMessage(err, t("moderation.reportFailed")));
      }
    } finally {
      setBusy(false);
    }
    // Outside the try/catch: a parent callback error must not look like a failed report.
    if (reported) onReported?.(result);
  };

  const submitted = outcome === "submitted";
  const heading = submitted
    ? t("moderation.thanksTitle")
    : outcome === "already"
      ? t("moderation.alreadyTitle")
      : t(TITLES[reportableType] ?? "moderation.reportFallbackTitle");
  const intro = submitted
    ? t("moderation.thanksText")
    : outcome === "already"
      ? t("moderation.alreadyText")
      : t("moderation.reportIntro");

  const Icon = submitted ? CheckCircle2 : Flag;
  const iconTone = submitted
    ? "bg-green-100 text-green-700"
    : outcome === "already"
      ? "bg-harvest-100 text-harvest-700"
      : "bg-red-50 text-red-700";

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) close();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl bg-surface p-6 shadow-lg focus:outline-none">
          <div className="flex items-start gap-3">
            <span className={`shrink-0 rounded-full p-2 ${iconTone}`} aria-hidden="true">
              <Icon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <Dialog.Title className="text-lg font-semibold text-gray-900">{heading}</Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-gray-600">{intro}</Dialog.Description>
            </div>
          </div>

          {outcome ? (
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={close}
                className="rounded-md bg-green-600 px-4 py-2 font-medium text-white hover:bg-brand-700"
              >
                {t("moderation.done")}
              </button>
            </div>
          ) : (
            <>
              {privacyNote && (
                <div className="mt-4 flex gap-2 rounded-lg bg-harvest-100 px-3 py-2.5 text-sm text-harvest-700">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <div>{privacyNote}</div>
                </div>
              )}

              <form onSubmit={submit} noValidate className="mt-5">
                <fieldset>
                  <legend className="text-sm font-medium text-gray-800">
                    {t("moderation.reasonLegend")}
                  </legend>
                  <div className="mt-2 space-y-1.5">
                    {REPORT_REASONS.map((value) => (
                      <label
                        key={value}
                        className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm text-gray-800 transition-colors ${
                          reason === value
                            ? "border-green-600 bg-green-50"
                            : "border-gray-200 hover:bg-gray-50"
                        }`}
                      >
                        <input
                          type="radio"
                          name="report-reason"
                          value={value}
                          checked={reason === value}
                          onChange={() => {
                            setReason(value);
                            setError("");
                          }}
                          className="h-4 w-4 shrink-0 accent-green-600"
                        />
                        <span>{t(`moderation.reason.${value}`)}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div className="mt-4">
                  <label htmlFor="report-details" className="block text-sm font-medium text-gray-800">
                    {t("moderation.details")}
                  </label>
                  <textarea
                    id="report-details"
                    name="details"
                    rows={3}
                    maxLength={REPORT_DETAILS_MAX}
                    value={details}
                    onChange={(event) => setDetails(event.target.value)}
                    placeholder={t("moderation.detailsPlaceholder")}
                    className="mt-1.5 w-full resize-y rounded-lg border border-gray-300 bg-surface px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-500/30"
                  />
                </div>

                {error && (
                  <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                    {error}
                  </p>
                )}

                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={close}
                    disabled={busy}
                    className="rounded-md px-4 py-2 font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-60"
                  >
                    {t("moderation.cancel")}
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-md bg-green-600 px-4 py-2 font-medium text-white hover:bg-brand-700 disabled:opacity-60"
                  >
                    {busy ? t("moderation.reporting") : t("moderation.report")}
                  </button>
                </div>
              </form>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
