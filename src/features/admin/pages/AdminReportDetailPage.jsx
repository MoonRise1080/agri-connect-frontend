import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AlertTriangle, ArrowLeft, CheckCircle2 } from "lucide-react";
import { AVATAR } from "@/constants/profile";
import { useI18n } from "@/i18n/languageContext";
import { getErrorMessage } from "@/lib/apiClient";
import { formatDateTime, formatShortDate } from "@/lib/format";
import { moderationErrorCode } from "@/features/moderation/api";
import { recheckAdminReport } from "../api";
import useAdminReport from "../hooks/useAdminReport";
import { fillTemplate, formatCount } from "../format";
import { reportReasonLabel, reportTargetLabel } from "../labels";
import { ADMIN_CARD, ADMIN_FOCUS_RING, ADMIN_PRIMARY_BUTTON } from "../ui";
import AdminEmptyState from "../components/AdminEmptyState";
import AdminPageHeader from "../components/AdminPageHeader";
import AdminPanel from "../components/AdminPanel";
import ReportAiReview from "../components/ReportAiReview";
import ReportDecisionPanel from "../components/ReportDecisionPanel";
import ReportDetailSkeleton from "../components/ReportDetailSkeleton";
import ReportSnapshot from "../components/ReportSnapshot";
import StatusBadge from "../components/StatusBadge";

// Backend report refusal codes handled by refreshing the detail (BE-5.6).
const REPORT_RESOLVED = "REPORT_RESOLVED";
const REPORT_PENDING = "REPORT_PENDING";
const FIELD_LABEL = "text-[13px] leading-5 font-medium text-gray-600";

function FactRow({ label, children }) {
  return (
    <div>
      <dt className={FIELD_LABEL}>{label}</dt>
      <dd className="mt-0.5 break-words text-sm font-medium text-gray-900">{children}</dd>
    </div>
  );
}

/** Side panel: report id, reason, reporter details, related count and when it was reported. */
function ReportFactsPanel({ report }) {
  const { t } = useI18n();
  const reportedAt = formatDateTime(report.created_at);

  return (
    <AdminPanel title={t("admin.reportDetail.detailsTitle")}>
      <dl className="space-y-3.5">
        <FactRow label={t("admin.reportDetail.reportId")}>#{report.id}</FactRow>
        <FactRow label={t("admin.reportDetail.reason")}>
          {reportReasonLabel(report.reason, t)}
        </FactRow>
        <div>
          <dt className={FIELD_LABEL}>{t("admin.reportDetail.details")}</dt>
          <dd className="mt-0.5 text-sm leading-6 text-gray-900">
            {report.details ? (
              <span className="whitespace-pre-wrap break-words">{report.details}</span>
            ) : (
              <span className="text-gray-600">{t("admin.reportDetail.noDetails")}</span>
            )}
          </dd>
        </div>
        <FactRow label={t("admin.reportDetail.related")}>
          <span className="tabular-nums">{formatCount(report.related_count)}</span>
        </FactRow>
        <FactRow label={t("admin.reportDetail.reportedAt")}>
          <span className="tabular-nums">{reportedAt ?? "—"}</span>
        </FactRow>
      </dl>
    </AdminPanel>
  );
}

/** Public-fields card for the reporter or the reported user (UserPublicResource only). */
function ReportUserCard({ heading, user }) {
  const { t } = useI18n();

  return (
    <AdminPanel title={heading}>
      {user ? (
        <div className="flex items-start gap-3">
          <img
            src={user.avatar_url || AVATAR.fallback}
            alt=""
            className="h-11 w-11 shrink-0 rounded-full border border-gray-200 object-cover"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-gray-900">{user.name}</p>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] leading-5 text-gray-600">
              <span>#{user.id}</span>
              {user.district && <span>{user.district}</span>}
            </p>
            {user.member_since && (
              <p className="mt-0.5 text-[13px] leading-5 text-gray-600">
                {fillTemplate(t("admin.reportDetail.memberSince"), {
                  date: formatShortDate(user.member_since) ?? "—",
                })}
              </p>
            )}
          </div>
        </div>
      ) : (
        <AdminEmptyState>{t("admin.reportDetail.userUnavailable")}</AdminEmptyState>
      )}
    </AdminPanel>
  );
}

/**
 * /admin/reports/:id — report detail (FE-9.4.2, plan §3.9, decisions UI18 + UI22).
 * Loads GET /api/admin/reports/{id} through useAdminReport. Main column: snapshot, AI review
 * (advisory only; recheck for ai_failed/ai_reviewed) and the decision form / recorded
 * decision. Side column: report facts, reporter and reported user (public fields). A
 * decision or recheck puts the returned detail straight in via replace(); REPORT_RESOLVED /
 * REPORT_PENDING on recheck close the action, show the API message and refresh the detail.
 */
export default function AdminReportDetailPage() {
  const { id } = useParams();
  const { t } = useI18n();
  const { status, data: report, error, retry, replace } = useAdminReport(id);
  const [notice, setNotice] = useState(null);
  const [rechecking, setRechecking] = useState(false);

  // A different report id starts without the previous report's notice or busy state.
  useEffect(() => {
    setNotice(null);
    setRechecking(false);
  }, [id]);

  const handleRecheck = async () => {
    if (rechecking || !report) return;
    setRechecking(true);
    setNotice(null);
    try {
      const updated = await recheckAdminReport(report.id);
      replace(updated);
      setNotice({ tone: "success", text: t("admin.reportDetail.recheckQueued") });
    } catch (err) {
      const code = moderationErrorCode(err);
      setNotice({ tone: "error", text: getErrorMessage(err, t("admin.reportDetail.recheckError")) });
      if (code === REPORT_RESOLVED || code === REPORT_PENDING) retry();
    } finally {
      setRechecking(false);
    }
  };

  const handleDecided = (updated) => {
    replace(updated);
    setNotice({ tone: "success", text: t("admin.reportDetail.decisionSaved") });
  };

  const handleDecisionConflict = (err) => {
    setNotice({ tone: "error", text: getErrorMessage(err, t("admin.reportDetail.decisionError")) });
    retry();
  };

  const title = fillTemplate(t("admin.reportDetail.title"), { id });
  const subtitle = report
    ? fillTemplate(t("admin.reportDetail.subtitle"), {
        target: reportTargetLabel(report.reportable_type, t),
        id: report.reportable_id,
        reason: reportReasonLabel(report.reason, t),
      })
    : undefined;

  return (
    <section>
      <Link
        to="/admin/reports"
        className={`inline-flex items-center gap-1.5 rounded-lg px-1 py-1 text-sm font-medium text-gray-600 transition-colors hover:text-gray-900 ${ADMIN_FOCUS_RING}`}
      >
        <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
        {t("admin.reportDetail.back")}
      </Link>

      <div className="mt-2">
        <AdminPageHeader title={title} description={subtitle}>
          {report && <StatusBadge status={report.status} />}
        </AdminPageHeader>
      </div>

      {notice && (
        <div
          role={notice.tone === "error" ? "alert" : "status"}
          className={`mt-5 flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm font-medium ${
            notice.tone === "error" ? "bg-red-50 text-red-700" : "bg-green-50 text-green-800"
          }`}
        >
          {notice.tone === "error" ? (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      <div className="mt-6">
        {status === "loading" && <ReportDetailSkeleton />}

        {status === "error" && (
          <div
            role="alert"
            className={`flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between ${ADMIN_CARD}`}
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
              <p className="text-sm font-medium text-gray-900">
                {getErrorMessage(error, t("admin.reportDetail.loadError"))}
              </p>
            </div>
            <button type="button" onClick={retry} className={ADMIN_PRIMARY_BUTTON}>
              {t("admin.reports.retry")}
            </button>
          </div>
        )}

        {status === "success" && report && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="order-2 space-y-6 lg:order-1 lg:col-span-8">
              <ReportSnapshot report={report} />
              <ReportAiReview report={report} rechecking={rechecking} onRecheck={handleRecheck} />
              <ReportDecisionPanel
                report={report}
                onDecided={handleDecided}
                onConflict={handleDecisionConflict}
              />
            </div>
            <aside className="order-1 space-y-6 lg:order-2 lg:col-span-4">
              <ReportFactsPanel report={report} />
              <ReportUserCard heading={t("admin.reportDetail.reporter")} user={report.reporter} />
              <ReportUserCard
                heading={t("admin.reportDetail.reportedUser")}
                user={report.reported_user}
              />
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}
