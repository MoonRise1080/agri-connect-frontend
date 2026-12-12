import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Button from "@/components/Button";
import { useAuth } from "@/context/authContext";
import { useI18n } from "@/i18n/languageContext";
import { safeRedirect } from "@/features/auth/safeRedirect";
import { REQUIRED_PROFILE_FIELDS } from "@/constants/profile";
import ProfileForm from "../components/ProfileForm";

const FIELD_LABELS = {
  phone: "profile.phone",
  nid: "profile.nid",
  division: "profile.division",
  district: "profile.district",
  address_line: "profile.addressLine",
};

/**
 * /profile/complete?redirect= (FE-1.2, decision FQ1). Shows what's missing and how far
 * along the user is; after a save that completes the profile, returns to `redirect`
 * (or /profile). The avatar is offered but doesn't count towards completion (AV4).
 */
export default function CompleteProfilePage() {
  const { user, missingFields, isProfileComplete } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [savedButIncomplete, setSavedButIncomplete] = useState(false);

  const redirect = params.get("redirect");
  const target = redirect && !redirect.startsWith("/profile/complete") ? safeRedirect(redirect) : "/profile";

  const total = REQUIRED_PROFILE_FIELDS.length;
  const done = total - missingFields.length;

  const handleSaved = (updated) => {
    if (updated.profile_complete) {
      navigate(target, { replace: true });
    } else {
      setSavedButIncomplete(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-gray-100 dark:bg-page">
      <Navbar />
      {/* Header band, same as the Produce and Equipment pages */}
      <header className="border-b border-gray-200 bg-surface">
        <div className="mx-auto max-w-5xl space-y-4 px-4 py-6 sm:px-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{t("profile.completeTitle")}</h1>
            <p className="mt-1 text-gray-600">{t("profile.completeIntro")}</p>
          </div>

          <div>
            <div className="mb-1.5 flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm">
              <span className="font-semibold text-gray-800">
                {t("profile.progress").replace("{done}", done).replace("{total}", total)}
              </span>
              {!isProfileComplete && (
                <span className="text-gray-700">
                  {t("profile.missing")}: {missingFields.map((f) => t(FIELD_LABELS[f] ?? f)).join(", ")}
                </span>
              )}
            </div>
            <div
              className="h-2.5 overflow-hidden rounded-full bg-gray-200 ring-1 ring-inset ring-gray-300"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={done}
            >
              <div className="h-full rounded-full bg-green-600 transition-all" style={{ width: `${(done / total) * 100}%` }} />
            </div>
          </div>

          {savedButIncomplete && !isProfileComplete && (
            <p role="status" className="rounded-lg border border-harvest-500/40 bg-harvest-100 p-3 text-sm font-medium text-harvest-700">
              {t("profile.savedStillMissing")}
            </p>
          )}

          {isProfileComplete && (
            <div className="flex items-center justify-between gap-4 rounded-lg border border-green-200 bg-green-50 p-3 text-green-800">
              <span className="flex items-center gap-2 text-sm font-medium">
                <CheckCircle2 className="h-5 w-5" />
                {t("profile.completeDone")}
              </span>
              <Button onClick={() => navigate(target, { replace: true })}>{t("profile.continue")}</Button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <section className="rounded-xl border border-gray-300 bg-surface p-6 shadow-md sm:p-8">
          <ProfileForm
            key={user.id}
            user={user}
            highlight={missingFields}
            onSaved={handleSaved}
            onCancel={redirect ? () => navigate(target) : undefined}
            submitLabel={t("profile.saveAndContinue")}
          />
        </section>
      </main>
      <Footer />
    </div>
  );
}
