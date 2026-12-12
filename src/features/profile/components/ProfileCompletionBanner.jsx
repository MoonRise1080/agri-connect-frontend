import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AlertTriangle, X } from "lucide-react";
import { useAuth } from "@/context/authContext";
import { useI18n } from "@/i18n/languageContext";
import { completeProfilePath } from "../hooks/useRequireCompleteProfile";

// Dismissed for this browser tab's session only (FE-1.3.2)
const DISMISS_KEY = "profileBannerDismissed";

function wasDismissed() {
  try {
    return sessionStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

/** Reminder shown to logged-in users whose profile is incomplete. Renders nothing otherwise. */
export default function ProfileCompletionBanner({ className = "" }) {
  const { isAuthenticated, isProfileComplete, missingFields } = useAuth();
  const { t } = useI18n();
  const location = useLocation();
  const [dismissed, setDismissed] = useState(wasDismissed);

  if (!isAuthenticated || isProfileComplete || dismissed) return null;

  const dismiss = () => {
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Storage unavailable: hide for this page view only
    }
    setDismissed(true);
  };

  return (
    <div className={`border-b border-harvest-500/40 bg-harvest-100 ${className}`}>
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <AlertTriangle className="h-5 w-5 shrink-0 text-harvest-700" aria-hidden="true" />
        <p className="flex-1 text-sm text-gray-800">
          <span className="font-semibold">{t("profile.bannerTitle")}</span>{" "}
          {t("profile.bannerText").replace("{count}", missingFields.length)}
        </p>
        <Link
          to={completeProfilePath(location.pathname + location.search)}
          className="shrink-0 rounded-md bg-green-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          {t("profile.bannerAction")}
        </Link>
        <button
          type="button"
          onClick={dismiss}
          aria-label={t("profile.bannerDismiss")}
          className="shrink-0 rounded-md p-1 text-gray-700 hover:bg-harvest-500/20"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
