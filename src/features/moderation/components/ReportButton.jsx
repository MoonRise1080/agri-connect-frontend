import { useState } from "react";
import { Flag } from "lucide-react";
import { useAuth } from "@/context/authContext";
import { useAuthPrompt } from "@/features/auth/authPromptContext";
import { useI18n } from "@/i18n/languageContext";
import ReportDialog from "./ReportDialog";

const LABELS = {
  produce: "moderation.reportListing",
  equipment: "moderation.reportListing",
  blog: "moderation.reportPost",
};

/**
 * Quiet "Report listing" / "Report post" trigger (FE-5.3; plan §3.6).
 * `reportableType`: "produce" | "equipment" | "blog"; `reportableId`: that item's id.
 * Guests get the login dialog over the page; any logged-in user opens the shared
 * ReportDialog straight away (owner 2026-12-25: reporting needs no completed profile).
 * Only type + id + reason + details are sent — the server takes the content snapshot.
 * Callers hide it on the owner's own content.
 */
export default function ReportButton({ reportableType, reportableId, className = "" }) {
  const { t } = useI18n();
  const { isAuthenticated, loading } = useAuth();
  const { openAuthPrompt } = useAuthPrompt();
  const [open, setOpen] = useState(false);

  const handleClick = () => {
    if (loading) return;
    if (isAuthenticated) setOpen(true);
    else openAuthPrompt(t("moderation.guestReason"));
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        disabled={loading}
        className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500/40 disabled:opacity-60 ${className}`}
      >
        <Flag className="h-4 w-4" aria-hidden="true" />
        {t(LABELS[reportableType] ?? "moderation.reportFallbackTitle")}
      </button>

      {/* Mounted only while open, so every opening starts from a fresh form */}
      {open && (
        <ReportDialog
          open
          reportableType={reportableType}
          reportableId={reportableId}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
