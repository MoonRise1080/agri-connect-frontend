import { useState } from "react";
import { AlertDialog } from "radix-ui";
import { Ban, CheckCircle2, Mail, Trash2, XCircle } from "lucide-react";
import { REPORT_DECISIONS } from "@/constants/admin";
import { REPORT_DECISION_NOTE_MAX } from "@/constants/moderation";
import { AVATAR } from "@/constants/profile";
import { getErrorMessage } from "@/lib/apiClient";
import { formatDateTime } from "@/lib/format";
import { moderationErrorCode } from "@/features/moderation/api";
import { useI18n } from "@/i18n/languageContext";
import { decideAdminReport } from "../api";
import { fillTemplate, formatCount } from "../format";
import { reportDecisionLabel } from "../labels";
import {
  ADMIN_FOCUS_RING,
  ADMIN_HELPER_SIZE,
  ADMIN_HELPER_TEXT,
  ADMIN_PRIMARY_BUTTON,
  ADMIN_SECONDARY_BUTTON,
} from "../ui";
import AdminPanel from "./AdminPanel";

const REPORT_RESOLVED = "REPORT_RESOLVED";
const FIELD_LABEL = "text-[13px] leading-5 font-medium text-gray-600";

const DECISION_META = {
  no_action: { icon: XCircle, effectKey: "admin.reportDetail.effect.no_action" },
  remove_content: { icon: Trash2, effectKey: "admin.reportDetail.effect.remove_content" },
  warn_user: { icon: Mail, effectKey: "admin.reportDetail.effect.warn_user" },
  suspend_user: { icon: Ban, effectKey: "admin.reportDetail.effect.suspend_user" },
};

/** Read-only card for a resolved report (FE-9.4.2): decision, note, deciding admin and time. */
function ResolvedDecisionCard({ report }) {
  const { t } = useI18n();
  const meta = DECISION_META[report.decision];
  const DecisionIcon = meta?.icon ?? CheckCircle2;
  const decision = reportDecisionLabel(report.decision, t);
  const decidedAt = formatDateTime(report.decided_at);
  const admin = report.decided_by;

  return (
    <AdminPanel
      title={t("admin.reportDetail.resolvedTitle")}
      meta={t("admin.reportDetail.resolvedMeta")}
    >
      <div className="flex items-start gap-3 rounded-xl bg-green-50 px-4 py-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-100 text-green-800">
          <DecisionIcon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-[13px] font-medium leading-5 text-green-800">
            {t("admin.reportDetail.decisionLabel")}
          </p>
          <p className="font-display text-xl font-semibold leading-snug tracking-[-0.01em] text-green-900">
            {decision || "—"}
          </p>
        </div>
      </div>

      <dl className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
        <div className="min-w-0">
          <dt className={FIELD_LABEL}>{t("admin.reportDetail.decidedBy")}</dt>
          <dd className="mt-1 text-sm text-gray-900">
            {admin ? (
              <span className="flex min-w-0 items-center gap-2">
                <img
                  src={admin.avatar_url || AVATAR.fallback}
                  alt=""
                  className="h-6 w-6 shrink-0 rounded-full border border-gray-200 object-cover"
                />
                <span className="min-w-0 truncate font-medium">{admin.name}</span>
                <span className="shrink-0 text-gray-600">#{admin.id}</span>
              </span>
            ) : (
              "—"
            )}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className={FIELD_LABEL}>{t("admin.reportDetail.decidedAt")}</dt>
          <dd className="mt-1 text-sm tabular-nums text-gray-900">{decidedAt ?? "—"}</dd>
        </div>
        <div className="min-w-0 sm:col-span-2">
          <dt className={FIELD_LABEL}>{t("admin.reportDetail.decisionNote")}</dt>
          <dd className="mt-1 text-sm leading-6 text-gray-900">
            {report.decision_note ? (
              <span className="whitespace-pre-wrap break-words">{report.decision_note}</span>
            ) : (
              <span className="text-gray-600">{t("admin.reportDetail.noNote")}</span>
            )}
          </dd>
        </div>
      </dl>
    </AdminPanel>
  );
}

/** Decision form + confirm step for an open report (FE-9.4.2). */
function DecisionForm({ report, onDecided, onConflict }) {
  const { t } = useI18n();
  const [decision, setDecision] = useState("");
  const [note, setNote] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");

  const trimmedNote = note.trim();
  const selectedMeta = DECISION_META[decision];
  const selectedLabel = decision ? reportDecisionLabel(decision, t) : "";
  const SelectedIcon = selectedMeta?.icon ?? CheckCircle2;
  const pending = report.status === "pending_ai";

  const openConfirm = (event) => {
    event.preventDefault();
    if (!decision) return;
    if (trimmedNote.length > REPORT_DECISION_NOTE_MAX) {
      setFormError(
        fillTemplate(t("admin.reportDetail.noteTooLong"), {
          max: formatCount(REPORT_DECISION_NOTE_MAX),
        })
      );
      return;
    }
    setFormError("");
    setError("");
    setConfirmOpen(true);
  };

  const confirm = async (event) => {
    event.preventDefault(); // keep the dialog open until the request finishes
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const payload = { decision };
      if (trimmedNote) payload.note = trimmedNote;
      const updated = await decideAdminReport(report.id, payload);
      setConfirmOpen(false);
      onDecided?.(updated);
    } catch (err) {
      if (moderationErrorCode(err) === REPORT_RESOLVED) {
        // Someone else (or a cascade) resolved it meanwhile: refresh the detail instead.
        setConfirmOpen(false);
        onConflict?.(err);
      } else {
        setError(getErrorMessage(err, t("admin.reportDetail.decisionError")));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminPanel
      title={t("admin.reportDetail.decisionTitle")}
      meta={t("admin.reportDetail.decisionMeta")}
    >
      {pending && (
        <p className="mb-4 rounded-xl bg-harvest-100 px-4 py-3 text-[13px] leading-5 text-harvest-700">
          {t("admin.reportDetail.decisionPendingHint")}
        </p>
      )}

      <form onSubmit={openConfirm} noValidate>
        <fieldset disabled={busy}>
          <legend className="text-sm font-semibold text-gray-900">
            {t("admin.reportDetail.decisionLegend")}
          </legend>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {REPORT_DECISIONS.map((value) => {
              const meta = DECISION_META[value];
              const DecisionIcon = meta.icon;
              const label = reportDecisionLabel(value, t);
              const effectId = `decision-effect-${value}`;
              const selected = decision === value;
              return (
                <label
                  key={value}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
                    selected
                      ? "border-green-600 bg-green-50/60"
                      : "border-gray-200 bg-surface hover:border-gray-300"
                  }`}
                >
                  <input
                    type="radio"
                    name="decision"
                    value={value}
                    checked={selected}
                    onChange={() => {
                      setDecision(value);
                      setFormError("");
                    }}
                    aria-label={label}
                    aria-describedby={effectId}
                    className="peer sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-gray-300 bg-surface peer-checked:border-green-700 peer-focus-visible:ring-2 peer-focus-visible:ring-green-600/50"
                  >
                    <span
                      className={`h-2.5 w-2.5 rounded-full bg-green-700 ${selected ? "" : "hidden"}`}
                    />
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                      <DecisionIcon className="h-4 w-4 shrink-0 text-gray-600" aria-hidden="true" />
                      {label}
                    </span>
                    <span id={effectId} className={`mt-1 block ${ADMIN_HELPER_TEXT}`}>
                      {t(meta.effectKey)}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-5">
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="decision-note" className={`font-medium text-gray-700 ${ADMIN_HELPER_SIZE}`}>
              {t("admin.reportDetail.noteLabel")}
            </label>
            <span id="decision-note-count" className={`tabular-nums ${ADMIN_HELPER_TEXT}`}>
              {note.length}/{REPORT_DECISION_NOTE_MAX}
            </span>
          </div>
          <textarea
            id="decision-note"
            value={note}
            onChange={(event) => {
              setNote(event.target.value);
              if (formError) setFormError("");
            }}
            maxLength={REPORT_DECISION_NOTE_MAX}
            rows={3}
            aria-describedby="decision-note-hint decision-note-count"
            placeholder={t("admin.reportDetail.notePlaceholder")}
            className={`mt-1.5 block w-full resize-y rounded-xl border border-gray-200 bg-surface px-3 py-2.5 text-sm leading-6 text-gray-900 transition-colors placeholder:text-gray-500 hover:border-gray-300 ${ADMIN_FOCUS_RING}`}
          />
          <p id="decision-note-hint" className={`mt-1 ${ADMIN_HELPER_TEXT}`}>
            {fillTemplate(t("admin.reportDetail.noteHint"), {
              max: formatCount(REPORT_DECISION_NOTE_MAX),
            })}
          </p>
        </div>

        {formError && (
          <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {formError}
          </p>
        )}

        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className={ADMIN_HELPER_TEXT}>{t("admin.reportDetail.decisionFooterHint")}</p>
          <button type="submit" disabled={!decision || busy} className={ADMIN_PRIMARY_BUTTON}>
            {t("admin.reportDetail.reviewAction")}
          </button>
        </div>
      </form>

      <AlertDialog.Root
        open={confirmOpen}
        onOpenChange={(next) => {
          if (busy) return;
          setConfirmOpen(next);
          if (!next) setError("");
        }}
      >
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
          <AlertDialog.Content className="fixed left-1/2 top-1/2 z-50 w-[90vw] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-gray-200 bg-surface p-6 shadow-lg focus:outline-none">
            <AlertDialog.Title className="font-display text-xl font-semibold leading-snug tracking-[-0.01em] text-gray-900">
              {t("admin.reportDetail.confirmTitle")}
            </AlertDialog.Title>
            <AlertDialog.Description asChild>
              <div className="mt-3 space-y-3 text-sm leading-6 text-gray-700">
                <p>
                  {fillTemplate(t("admin.reportDetail.confirmIntro"), { id: report.id })}
                </p>
                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="flex items-center gap-2 font-semibold text-gray-900">
                    <SelectedIcon
                      className="h-4 w-4 shrink-0 text-gray-600"
                      aria-hidden="true"
                    />
                    {selectedLabel}
                  </p>
                  <p className="mt-1.5 text-[13px] leading-5 text-gray-700">
                    {selectedMeta ? t(selectedMeta.effectKey) : ""}
                  </p>
                </div>
                {trimmedNote && (
                  <div>
                    <p className="text-[13px] font-medium text-gray-600">
                      {t("admin.reportDetail.decisionNote")}
                    </p>
                    <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-gray-900">
                      {trimmedNote}
                    </p>
                  </div>
                )}
                <p className={ADMIN_HELPER_TEXT}>{t("admin.reportDetail.confirmFinal")}</p>
              </div>
            </AlertDialog.Description>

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
                  {t("admin.reportDetail.cancel")}
                </button>
              </AlertDialog.Cancel>
              <AlertDialog.Action asChild>
                <button
                  type="button"
                  onClick={confirm}
                  disabled={busy}
                  className={ADMIN_PRIMARY_BUTTON}
                >
                  {busy ? t("admin.reportDetail.saving") : t("admin.reportDetail.confirmAction")}
                </button>
              </AlertDialog.Action>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </AdminPanel>
  );
}

/**
 * Decision panel on /admin/reports/:id (FE-9.4.2, UI18). A resolved report shows the
 * read-only outcome; any other status shows the four decisions with their effects, an
 * optional note (≤ REPORT_DECISION_NOTE_MAX) and a confirm dialog before the POST.
 */
export default function ReportDecisionPanel({ report, onDecided, onConflict }) {
  if (report.status === "resolved") {
    return <ResolvedDecisionCard report={report} />;
  }
  return <DecisionForm report={report} onDecided={onDecided} onConflict={onConflict} />;
}
