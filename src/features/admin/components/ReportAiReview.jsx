import { Info, RefreshCw } from "lucide-react";
import { useI18n } from "@/i18n/languageContext";
import { formatDateTime } from "@/lib/format";
import { formatConfidence } from "../format";
import {
  aiCategoryLabel,
  reportDecisionLabel,
  reportSeverityLabel,
  reportVerdictLabel,
} from "../labels";
import {
  ADMIN_HELPER_TEXT,
  ADMIN_SECONDARY_BUTTON,
  VERDICT_FALLBACK,
  VERDICT_TONES,
} from "../ui";
import AdminEmptyState from "./AdminEmptyState";
import AdminPanel from "./AdminPanel";

const LABEL = "text-[13px] leading-5 font-medium text-gray-600";

function Stat({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className={LABEL}>{label}</dt>
      <dd className="mt-1">{children}</dd>
    </div>
  );
}

function emptyCopy(t, status) {
  if (status === "pending_ai") return t("admin.reportDetail.aiEmptyPending");
  if (status === "ai_failed") return t("admin.reportDetail.aiEmptyFailed");
  return t("admin.reportDetail.aiEmptyNone");
}

/**
 * AI advisory card on /admin/reports/:id (FE-9.4.2, UI18): always marked "advisory only — an
 * admin decides". Shows verdict, categories, severity, confidence, summary, recommendation,
 * evidence, model and checked time when `ai_report` exists; otherwise a status-specific empty
 * state. "Recheck with AI" is offered only for `ai_failed` and `ai_reviewed` reports.
 */
export default function ReportAiReview({ report, rechecking, onRecheck }) {
  const { t } = useI18n();
  const ai =
    report.ai_report && typeof report.ai_report === "object" && !Array.isArray(report.ai_report)
      ? report.ai_report
      : null;
  const canRecheck = report.status === "ai_failed" || report.status === "ai_reviewed";
  const checkedAt = formatDateTime(report.ai_checked_at);
  const verdict = ai ? reportVerdictLabel(ai.verdict, t) : "";
  const severity = ai ? reportSeverityLabel(ai.severity, t) : "";
  const confidence = ai ? formatConfidence(ai.confidence) : "";
  const recommendation = ai ? reportDecisionLabel(ai.recommendation, t) : "";
  const categories = Array.isArray(ai?.categories) ? ai.categories : [];
  const evidence = Array.isArray(ai?.evidence) ? ai.evidence : [];

  return (
    <AdminPanel
      title={t("admin.reportDetail.aiTitle")}
      action={
        canRecheck ? (
          <button
            type="button"
            onClick={onRecheck}
            disabled={rechecking}
            className={ADMIN_SECONDARY_BUTTON}
          >
            <RefreshCw
              className={`h-4 w-4 shrink-0 ${
                rechecking ? "animate-spin motion-reduce:animate-none" : ""
              }`}
              aria-hidden="true"
            />
            {rechecking ? t("admin.reportDetail.rechecking") : t("admin.reportDetail.recheck")}
          </button>
        ) : undefined
      }
    >
      <div className="flex items-start gap-2.5 rounded-xl bg-harvest-100 px-3.5 py-2.5 text-harvest-700">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p className="text-[13px] font-medium leading-5">
          {t("admin.reportDetail.aiAdvisory")}
        </p>
      </div>

      {ai ? (
        <div className="mt-4 space-y-5">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
            <Stat label={t("admin.reportDetail.aiVerdict")}>
              <span
                className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  Object.hasOwn(VERDICT_TONES, ai.verdict)
                    ? VERDICT_TONES[ai.verdict]
                    : VERDICT_FALLBACK
                }`}
              >
                {verdict || "—"}
              </span>
            </Stat>
            <Stat label={t("admin.reportDetail.aiSeverity")}>
              <span className="text-sm font-semibold text-gray-900">{severity || "—"}</span>
            </Stat>
            <Stat label={t("admin.reportDetail.aiConfidence")}>
              <span className="text-sm font-semibold tabular-nums text-gray-900">
                {confidence || "—"}
              </span>
            </Stat>
          </dl>

          <div>
            <p className={LABEL}>{t("admin.reportDetail.aiCategories")}</p>
            {categories.length > 0 ? (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {categories.map((category, index) => (
                  <span
                    key={`${category}-${index}`}
                    className="inline-flex rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-700"
                  >
                    {aiCategoryLabel(category, t)}
                  </span>
                ))}
              </div>
            ) : (
              <p className={`mt-1 ${ADMIN_HELPER_TEXT}`}>—</p>
            )}
          </div>

          <div>
            <p className={LABEL}>{t("admin.reportDetail.aiSummary")}</p>
            <p className="mt-1 max-w-[70ch] whitespace-pre-wrap break-words text-sm leading-6 text-gray-900">
              {ai.summary || "—"}
            </p>
          </div>

          <div>
            <p className={LABEL}>{t("admin.reportDetail.aiRecommendation")}</p>
            <p className="mt-0.5 text-sm font-semibold text-gray-900">{recommendation || "—"}</p>
          </div>

          <div>
            <p className={LABEL}>{t("admin.reportDetail.aiEvidence")}</p>
            {evidence.length > 0 ? (
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-6 text-gray-900">
                {evidence.map((item, index) => (
                  <li key={index} className="break-words">
                    {String(item)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className={`mt-1 ${ADMIN_HELPER_TEXT}`}>
                {t("admin.reportDetail.aiEvidenceEmpty")}
              </p>
            )}
          </div>

          <dl className="flex flex-wrap gap-x-6 gap-y-1 border-t border-gray-200/70 pt-4 text-[13px] leading-5 text-gray-600">
            <div className="flex min-w-0 flex-wrap gap-x-1.5">
              <dt className="font-medium">{t("admin.reportDetail.aiModel")}</dt>
              <dd className="break-all text-gray-700">{report.ai_model || "—"}</dd>
            </div>
            <div className="flex flex-wrap gap-x-1.5">
              <dt className="font-medium">{t("admin.reportDetail.aiChecked")}</dt>
              <dd className="tabular-nums text-gray-700">{checkedAt ?? "—"}</dd>
            </div>
          </dl>
        </div>
      ) : (
        <div className="mt-4">
          <AdminEmptyState>{emptyCopy(t, report.status)}</AdminEmptyState>
        </div>
      )}
    </AdminPanel>
  );
}
