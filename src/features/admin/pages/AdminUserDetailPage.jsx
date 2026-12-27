import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AlertDialog } from "radix-ui";
import { AlertTriangle, ArrowLeft, Ban, CheckCircle2, CircleCheck } from "lucide-react";
import { ADMIN_REASON_MAX } from "@/constants/admin";
import { AVATAR } from "@/constants/profile";
import { useAuth } from "@/context/authContext";
import { useI18n } from "@/i18n/languageContext";
import { getErrorMessage } from "@/lib/apiClient";
import { formatDateTime, formatShortDate } from "@/lib/format";
import { moderationErrorCode } from "@/features/moderation/api";
import { suspendAdminUser, unsuspendAdminUser } from "../api";
import useAdminUser from "../hooks/useAdminUser";
import { fillTemplate, formatCount } from "../format";
import {
  ADMIN_CARD,
  ADMIN_DANGER_BUTTON,
  ADMIN_FOCUS_RING,
  ADMIN_HELPER_SIZE,
  ADMIN_HELPER_TEXT,
  ADMIN_PRIMARY_BUTTON,
  ADMIN_SECONDARY_BUTTON,
  PANEL_ACTION_LINK,
} from "../ui";
import AdminPageHeader from "../components/AdminPageHeader";
import AdminPanel from "../components/AdminPanel";
import StatTile from "../components/StatTile";
import UserDetailSkeleton from "../components/UserDetailSkeleton";
import UserRoleBadge from "../components/UserRoleBadge";
import UserStatusBadge from "../components/UserStatusBadge";

// Backend refusal codes handled by refreshing the user (BE-9.3).
const ALREADY_SUSPENDED = "ALREADY_SUSPENDED";
const NOT_SUSPENDED = "NOT_SUSPENDED";

const FIELD_LABEL = "text-[13px] leading-5 font-medium text-gray-600";
const MUTED_VALUE = "font-normal text-gray-600";

function FactRow({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className={FIELD_LABEL}>{label}</dt>
      <dd className="mt-0.5 break-words text-sm font-medium text-gray-900">{children}</dd>
    </div>
  );
}

/** Public-fields profile card (UserPublicResource fields only). */
function ProfileCard({ user }) {
  const { t } = useI18n();
  const memberSince = formatShortDate(user.member_since || user.created_at);

  return (
    <AdminPanel title={t("admin.userDetail.profileTitle")}>
      <div className="flex items-start gap-3.5">
        <img
          src={user.avatar_url || AVATAR.fallback}
          alt=""
          className="h-14 w-14 shrink-0 rounded-full border border-gray-200 object-cover"
        />
        <div className="min-w-0">
          <p className="break-words text-base font-semibold leading-snug text-gray-900">
            {user.name}
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] leading-5 text-gray-600">
            <span>#{user.id}</span>
            {user.district && <span>{user.district}</span>}
          </p>
          {memberSince && (
            <p className="mt-0.5 text-[13px] leading-5 text-gray-600">
              {fillTemplate(t("admin.userDetail.memberSince"), { date: memberSince })}
            </p>
          )}
        </div>
      </div>
    </AdminPanel>
  );
}

/** Admin-only account fields: email, phone, masked NID, role, suspension state and times. */
function AccountPanel({ user }) {
  const { t } = useI18n();
  const joined = formatShortDate(user.created_at);
  const lastActive = formatDateTime(user.last_active_at);
  const suspendedSince = formatDateTime(user.suspended_at);
  const nid = user.has_nid && user.nid_masked ? user.nid_masked : null;
  const notProvided = <span className={MUTED_VALUE}>{t("admin.userDetail.notProvided")}</span>;

  return (
    <AdminPanel title={t("admin.userDetail.accountTitle")}>
      <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
        <FactRow label={t("admin.userDetail.email")}>
          <span className="break-all">{user.email || "—"}</span>
        </FactRow>
        <FactRow label={t("admin.userDetail.phone")}>
          {user.phone ? <span className="tabular-nums">{user.phone}</span> : notProvided}
        </FactRow>
        <FactRow label={t("admin.userDetail.nid")}>
          {nid ? <span className="tabular-nums">{nid}</span> : notProvided}
        </FactRow>
        <FactRow label={t("admin.userDetail.role")}>
          <UserRoleBadge role={user.role} />
        </FactRow>
        <FactRow label={t("admin.userDetail.status")}>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <UserStatusBadge suspended={Boolean(user.suspended_at)} />
            {user.suspended_at && suspendedSince && (
              <span className={`tabular-nums ${MUTED_VALUE}`}>
                {fillTemplate(t("admin.userDetail.suspendedSince"), { date: suspendedSince })}
              </span>
            )}
          </span>
        </FactRow>
        <FactRow label={t("admin.userDetail.joined")}>
          <span className="tabular-nums">{joined ?? "—"}</span>
        </FactRow>
        <FactRow label={t("admin.userDetail.lastActive")}>
          <span className="tabular-nums">{lastActive ?? t("admin.userDetail.never")}</span>
        </FactRow>
      </dl>
    </AdminPanel>
  );
}

/**
 * Content, report and contact-reveal counts. The reports queue has no per-user filter, so the
 * report counts are plain figures next to a link to the full /admin/reports queue.
 */
function ActivityPanel({ user }) {
  const { t } = useI18n();

  return (
    <AdminPanel title={t("admin.userDetail.activityTitle")}>
      <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-3">
        <StatTile
          size="sm"
          label={t("admin.userDetail.produceCount")}
          value={formatCount(user.produce_count)}
        />
        <StatTile
          size="sm"
          label={t("admin.userDetail.equipmentCount")}
          value={formatCount(user.equipment_count)}
        />
        <StatTile
          size="sm"
          label={t("admin.userDetail.blogCount")}
          value={formatCount(user.blog_count)}
        />
      </dl>

      <div className="mt-6 border-t border-gray-200/70 pt-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-gray-900">
              {t("admin.userDetail.reportsHeading")}
            </h3>
            <p className={`mt-0.5 ${ADMIN_HELPER_TEXT}`}>
              {t("admin.userDetail.reportsHint")}
            </p>
          </div>
          <Link to="/admin/reports" className={PANEL_ACTION_LINK}>
            {t("admin.userDetail.openReports")}
          </Link>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-x-8 gap-y-5">
          <StatTile
            size="sm"
            label={t("admin.userDetail.reportsFiled")}
            value={formatCount(user.reports_filed_count)}
          />
          <StatTile
            size="sm"
            label={t("admin.userDetail.reportsAgainst")}
            value={formatCount(user.reports_against_count)}
          />
        </dl>
      </div>

      <div className="mt-6 border-t border-gray-200/70 pt-5">
        <h3 className="text-sm font-semibold text-gray-900">
          {t("admin.userDetail.revealsHeading")}
        </h3>
        <dl className="mt-3 grid grid-cols-2 gap-x-8 gap-y-5">
          <StatTile
            size="sm"
            label={t("admin.userDetail.revealsGiven")}
            value={formatCount(user.contact_reveals_given_count)}
          />
          <StatTile
            size="sm"
            label={t("admin.userDetail.revealsReceived")}
            value={formatCount(user.contact_reveals_received_count)}
          />
        </dl>
      </div>
    </AdminPanel>
  );
}

/** "User suspended." plus the cascade counts (singular / plural, or none). */
function suspendedNoticeText(cascade, t) {
  const about = Math.max(0, Number(cascade?.reports_about_resolved ?? 0));
  const filed = Math.max(0, Number(cascade?.reports_filed_resolved ?? 0));
  let summary = t("admin.userDetail.cascadeNone");
  if (about > 0 || filed > 0) {
    const parts = [];
    if (about > 0) {
      parts.push(
        fillTemplate(
          t(
            about === 1
              ? "admin.userDetail.cascadeAboutOne"
              : "admin.userDetail.cascadeAboutMany"
          ),
          { count: formatCount(about) }
        )
      );
    }
    if (filed > 0) {
      parts.push(
        fillTemplate(
          t(
            filed === 1
              ? "admin.userDetail.cascadeFiledOne"
              : "admin.userDetail.cascadeFiledMany"
          ),
          { count: formatCount(filed) }
        )
      );
    }
    summary = parts.join(" ");
  }
  return `${t("admin.userDetail.suspendedNotice")} ${summary}`;
}

/** Suspend confirmation: optional reason (≤ ADMIN_REASON_MAX) + explicit cascade warning. */
function SuspendUserDialog({ user, onClose, onSuccess, onConflict }) {
  const { t } = useI18n();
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
        fillTemplate(t("admin.userDetail.reasonTooLong"), {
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
      const result = await suspendAdminUser(user.id, payload);
      onSuccess(result);
    } catch (err) {
      if (moderationErrorCode(err) === ALREADY_SUSPENDED) {
        // Already suspended elsewhere: refresh the user instead of leaving the dialog open.
        onConflict(err);
      } else {
        setError(getErrorMessage(err, t("admin.userDetail.suspendError")));
      }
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
        <AlertDialog.Content className="fixed left-1/2 top-1/2 z-50 w-[90vw] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-gray-200 bg-surface p-6 shadow-lg focus:outline-none">
          <AlertDialog.Title className="font-display text-xl font-semibold leading-snug tracking-[-0.01em] text-gray-900">
            {fillTemplate(t("admin.userDetail.suspendTitle"), { name: user.name })}
          </AlertDialog.Title>
          <AlertDialog.Description asChild>
            <div className="mt-3 space-y-3 text-sm leading-6 text-gray-700">
              <p>
                {fillTemplate(t("admin.userDetail.suspendIntro"), {
                  name: user.name,
                  id: user.id,
                })}
              </p>
              <p>{t("admin.userDetail.suspendEffect")}</p>
              <div className="flex items-start gap-2.5 rounded-xl bg-harvest-100 px-3.5 py-3 text-harvest-700">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold leading-5">
                    {t("admin.userDetail.suspendCascade")}
                  </p>
                  <p className="mt-1 text-[13px] leading-5">
                    {t("admin.userDetail.suspendCascadeHint")}
                  </p>
                </div>
              </div>
            </div>
          </AlertDialog.Description>

          <div className="mt-4">
            <div className="flex items-baseline justify-between gap-3">
              <label
                htmlFor="suspend-reason"
                className={`font-medium text-gray-700 ${ADMIN_HELPER_SIZE}`}
              >
                {t("admin.userDetail.reasonLabel")}
              </label>
              <span id="suspend-reason-count" className={`tabular-nums ${ADMIN_HELPER_TEXT}`}>
                {reason.length}/{ADMIN_REASON_MAX}
              </span>
            </div>
            <textarea
              id="suspend-reason"
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                if (formError) setFormError("");
              }}
              maxLength={ADMIN_REASON_MAX}
              rows={3}
              aria-describedby="suspend-reason-hint suspend-reason-count"
              placeholder={t("admin.userDetail.reasonPlaceholder")}
              className={`mt-1.5 block w-full resize-y rounded-xl border border-gray-200 bg-surface px-3 py-2.5 text-sm leading-6 text-gray-900 transition-colors placeholder:text-gray-500 hover:border-gray-300 ${ADMIN_FOCUS_RING}`}
            />
            <p id="suspend-reason-hint" className={`mt-1 ${ADMIN_HELPER_TEXT}`}>
              {fillTemplate(t("admin.userDetail.reasonHint"), {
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
                {t("admin.userDetail.cancel")}
              </button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <button
                type="button"
                onClick={confirm}
                disabled={busy}
                className={ADMIN_DANGER_BUTTON}
              >
                {busy ? t("admin.userDetail.suspending") : t("admin.userDetail.suspendConfirm")}
              </button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

/** Unsuspend confirmation (no reason: the backend takes none; reports are left untouched). */
function UnsuspendUserDialog({ user, onClose, onSuccess, onConflict }) {
  const { t } = useI18n();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const confirm = async (event) => {
    event.preventDefault(); // keep the dialog open until the request finishes
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      const updated = await unsuspendAdminUser(user.id);
      onSuccess(updated);
    } catch (err) {
      if (moderationErrorCode(err) === NOT_SUSPENDED) {
        // Already active elsewhere: refresh the user instead of leaving the dialog open.
        onConflict(err);
      } else {
        setError(getErrorMessage(err, t("admin.userDetail.unsuspendError")));
      }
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
        <AlertDialog.Content className="fixed left-1/2 top-1/2 z-50 w-[90vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-gray-200 bg-surface p-6 shadow-lg focus:outline-none">
          <AlertDialog.Title className="font-display text-xl font-semibold leading-snug tracking-[-0.01em] text-gray-900">
            {fillTemplate(t("admin.userDetail.unsuspendTitle"), { name: user.name })}
          </AlertDialog.Title>
          <AlertDialog.Description className="mt-3 text-sm leading-6 text-gray-700">
            {t("admin.userDetail.unsuspendText")}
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
                {t("admin.userDetail.cancel")}
              </button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <button
                type="button"
                onClick={confirm}
                disabled={busy}
                className={ADMIN_PRIMARY_BUTTON}
              >
                {busy ? t("admin.userDetail.unsuspending") : t("admin.userDetail.unsuspendConfirm")}
              </button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

/**
 * /admin/users/:id — user detail (FE-9.5.3, plan §3.9, decisions UI19 + UI22).
 * Loads GET /api/admin/users/{id} through useAdminUser. Main column: admin account fields and
 * activity counts (with a link to the reports queue); side column: public profile card.
 * Admins can suspend (dialog with optional reason ≤ ADMIN_REASON_MAX and the report-cascade
 * warning; the response's user + cascade counts replace the page) or unsuspend; the own
 * account can't be suspended. ALREADY_SUSPENDED / NOT_SUSPENDED close the dialog, show the
 * API message as a page alert and refresh the user with retry().
 */
export default function AdminUserDetailPage() {
  const { id } = useParams();
  const { t } = useI18n();
  const { user: currentUser } = useAuth();
  const { status, data: user, error, retry, replace } = useAdminUser(id);
  const [notice, setNotice] = useState(null);
  const [dialog, setDialog] = useState(null);

  // A different user id starts without the previous user's notice or open dialog.
  useEffect(() => {
    setNotice(null);
    setDialog(null);
  }, [id]);

  const isSelf = Boolean(user && currentUser && String(user.id) === String(currentUser.id));
  const title = user ? user.name : fillTemplate(t("admin.userDetail.title"), { id });

  const closeDialog = () => setDialog(null);

  const handleSuspended = (result) => {
    replace(result.user);
    setDialog(null);
    setNotice({ tone: "success", text: suspendedNoticeText(result.cascade, t) });
  };

  const handleUnsuspended = (updated) => {
    replace(updated);
    setDialog(null);
    setNotice({ tone: "success", text: t("admin.userDetail.unsuspendedNotice") });
  };

  const handleSuspendConflict = (err) => {
    setDialog(null);
    setNotice({ tone: "error", text: getErrorMessage(err, t("admin.userDetail.suspendError")) });
    retry();
  };

  const handleUnsuspendConflict = (err) => {
    setDialog(null);
    setNotice({ tone: "error", text: getErrorMessage(err, t("admin.userDetail.unsuspendError")) });
    retry();
  };

  return (
    <section>
      <Link
        to="/admin/users"
        className={`inline-flex items-center gap-1.5 rounded-lg px-1 py-1 text-sm font-medium text-gray-600 transition-colors hover:text-gray-900 ${ADMIN_FOCUS_RING}`}
      >
        <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
        {t("admin.userDetail.back")}
      </Link>

      <div className="mt-2">
        <AdminPageHeader
          title={title}
          description={user ? t("admin.userDetail.subtitle") : undefined}
        >
          {user && (
            <>
              <UserStatusBadge suspended={Boolean(user.suspended_at)} />
              {isSelf ? (
                <span className={ADMIN_HELPER_TEXT}>{t("admin.userDetail.ownAccount")}</span>
              ) : user.suspended_at ? (
                <button
                  type="button"
                  onClick={() => setDialog("unsuspend")}
                  className={ADMIN_PRIMARY_BUTTON}
                >
                  <CircleCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {t("admin.userDetail.unsuspend")}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setDialog("suspend")}
                  className={ADMIN_DANGER_BUTTON}
                >
                  <Ban className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {t("admin.userDetail.suspend")}
                </button>
              )}
            </>
          )}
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
        {status === "loading" && <UserDetailSkeleton />}

        {status === "error" && (
          <div
            role="alert"
            className={`flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between ${ADMIN_CARD}`}
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
              <p className="text-sm font-medium text-gray-900">
                {getErrorMessage(error, t("admin.userDetail.loadError"))}
              </p>
            </div>
            <button type="button" onClick={retry} className={ADMIN_PRIMARY_BUTTON}>
              {t("admin.users.retry")}
            </button>
          </div>
        )}

        {status === "success" && user && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="order-2 space-y-6 lg:order-1 lg:col-span-8">
              <AccountPanel user={user} />
              <ActivityPanel user={user} />
            </div>
            <aside className="order-1 space-y-6 lg:order-2 lg:col-span-4">
              <ProfileCard user={user} />
            </aside>
          </div>
        )}
      </div>

      {status === "success" && user && dialog === "suspend" && !isSelf && (
        <SuspendUserDialog
          user={user}
          onClose={closeDialog}
          onSuccess={handleSuspended}
          onConflict={handleSuspendConflict}
        />
      )}
      {status === "success" && user && dialog === "unsuspend" && !isSelf && (
        <UnsuspendUserDialog
          user={user}
          onClose={closeDialog}
          onSuccess={handleUnsuspended}
          onConflict={handleUnsuspendConflict}
        />
      )}
    </section>
  );
}
