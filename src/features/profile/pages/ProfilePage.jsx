import { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, CheckCircle2, ChevronRight, Mail, Pencil, ShieldCheck } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Button from "@/components/Button";
import { useAuth } from "@/context/authContext";
import { useI18n } from "@/i18n/languageContext";
import { AVATAR } from "@/constants/profile";
import { formatMonthYear } from "@/lib/format";
import ProfileForm from "../components/ProfileForm";
import ProfileCompletionBanner from "../components/ProfileCompletionBanner";
import ChatPromptBanner from "@/features/messaging/components/ChatPromptBanner";
import BlockedUsersSection from "@/features/moderation/components/BlockedUsersSection";

/** One read-only row: label and value, or "Not added" (amber when the field is required). */
function DetailRow({ label, value, required = false }) {
  const { t } = useI18n();
  return (
    <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
      <dt className="text-sm font-semibold text-gray-700">{label}</dt>
      <dd className="text-gray-900 sm:col-span-2">
        {value || (
          <span className={required ? "font-medium text-harvest-700" : "text-gray-600"}>
            {t("profile.notAdded")}
          </span>
        )}
      </dd>
    </div>
  );
}

function DetailSection({ title, children }) {
  return (
    <section className="border-b border-gray-200 py-6 first:pt-0 last:border-b-0 last:pb-0">
      <h2 className="mb-1 text-base font-semibold text-gray-900">{title}</h2>
      <dl className="divide-y divide-gray-200">{children}</dl>
    </section>
  );
}

/** "+8801712345678" → "+880 1712-345678" */
function formatPhone(phone) {
  const match = /^\+880(\d{4})(\d{6})$/.exec(phone ?? "");
  return match ? `+880 ${match[1]}-${match[2]}` : phone;
}

/**
 * /profile (FE-1.3.1): the user's details, and the profile edit menu (ProfileForm,
 * avatar included). The API never returns the full NID, only `nid_masked`.
 * Below the details, in view mode only, the "Blocked users" card (FE-5.5: GET /api/blocks).
 */
export default function ProfilePage() {
  const { user, isProfileComplete } = useAuth();
  const { t, lang } = useI18n();
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);

  const memberSince = formatMonthYear(user.created_at, lang);

  const startEditing = () => {
    setSaved(false);
    setEditing(true);
  };

  return (
    <div className="flex min-h-screen flex-col bg-gray-100 dark:bg-page">
      <Navbar />
      <ProfileCompletionBanner />
      <ChatPromptBanner />

      {/* Header band, same as the other pages */}
      <header className="border-b border-gray-200 bg-surface">
        <div className="mx-auto flex max-w-5xl flex-col gap-5 px-4 py-6 sm:flex-row sm:items-center sm:px-6">
          <div className="h-24 w-24 shrink-0 overflow-hidden rounded-full border-4 border-green-500 bg-gray-100">
            <img src={user.avatar_url || AVATAR.fallback} alt={t("profile.avatarAlt")} className="h-full w-full object-cover" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-3xl font-bold text-gray-900">{user.name}</h1>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-gray-700">
              <span className="flex items-center gap-1.5">
                <Mail className="h-4 w-4 text-green-600" aria-hidden="true" />
                {user.email}
              </span>
              {memberSince && (
                <span className="flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4 text-green-600" aria-hidden="true" />
                  {t("profile.memberSince")} {memberSince}
                </span>
              )}
              {isProfileComplete && (
                <span className="flex items-center gap-1.5 font-medium text-green-700">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  {t("profile.completeBadge")}
                </span>
              )}
            </div>
          </div>
          {!editing && (
            <Button onClick={startEditing} className="inline-flex items-center gap-2 self-start rounded-md bg-green-600 px-4 py-2 font-semibold text-white hover:bg-brand-700 sm:self-auto">
              <Pencil className="h-4 w-4" aria-hidden="true" />
              {t("profile.edit")}
            </Button>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        {saved && (
          <p role="status" className="mb-6 flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm font-medium text-green-800">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            {t("profile.savedMessage")}
          </p>
        )}

        <div className="rounded-xl border border-gray-300 bg-surface p-6 shadow-md sm:p-8">
          {editing ? (
            <ProfileForm
              key={user.id}
              user={user}
              onCancel={() => setEditing(false)}
              onSaved={() => {
                setEditing(false);
                setSaved(true);
              }}
            />
          ) : (
            <>
              <DetailSection title={t("profile.sectionIdentity")}>
                <DetailRow label={t("profile.phone")} value={formatPhone(user.phone)} required />
                <DetailRow label={t("profile.nid")} value={user.nid_masked} required />
              </DetailSection>
              <DetailSection title={t("profile.sectionAddress")}>
                <DetailRow label={t("profile.division")} value={user.division} required />
                <DetailRow label={t("profile.district")} value={user.district} required />
                <DetailRow label={t("profile.upazila")} value={user.upazila} />
                <DetailRow label={t("profile.addressLine")} value={user.address_line} required />
              </DetailSection>
              <DetailSection title={t("profile.sectionPrivacy")}>
                <DetailRow
                  label={t("profile.showPhone")}
                  value={user.show_phone_on_listings ? t("profile.shown") : t("profile.hidden")}
                />
              </DetailSection>
            </>
          )}
        </div>

        {!editing && user?.is_admin && (
          <div className="mt-6">
            <Link
              to="/admin"
              className="flex items-center gap-4 rounded-xl border border-gray-300 bg-surface p-5 shadow-sm transition-colors hover:border-green-600 hover:bg-green-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600/60 focus-visible:ring-offset-2 focus-visible:ring-offset-page"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-green-600 text-white">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-base font-semibold text-gray-900">
                  {t("admin.entry")}
                </span>
                <span className="block text-sm text-gray-600">{t("admin.entryHint")}</span>
              </span>
              <ChevronRight className="h-5 w-5 shrink-0 text-gray-500" aria-hidden="true" />
            </Link>
          </div>
        )}

        {!editing && (
          <div className="mt-6">
            <BlockedUsersSection />
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
