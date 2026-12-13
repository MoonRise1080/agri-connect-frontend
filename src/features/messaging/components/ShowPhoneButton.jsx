import { useState } from "react";
import { Check, Copy, Phone } from "lucide-react";
import { getErrorMessage } from "@/lib/apiClient";
import { useI18n } from "@/i18n/languageContext";
import useRequireCompleteProfile from "@/features/profile/hooks/useRequireCompleteProfile";
import { revealPhone } from "../api";

/** "+8801712345678" → "+880 1712-345678" */
function formatPhone(phone) {
  const match = /^\+880(\d{4})(\d{6})$/.exec(phone ?? "");
  return match ? `+880 ${match[1]}-${match[2]}` : phone;
}

/**
 * "Show phone number" for someone else's listing (owner decision 2026-12-13: phone now,
 * chat comes with ContactSellerButton in FE-3.1). `type`: "produce" | "equipment".
 * Guests get the login dialog; incomplete profiles go to the completion page (BE-2.3 needs both).
 * The number is copied to the clipboard and stays on screen (with a tel: link) to select or call.
 */
export default function ShowPhoneButton({ type, listing }) {
  const { t } = useI18n();
  const guard = useRequireCompleteProfile();
  const [phone, setPhone] = useState(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!listing.contact?.phone_available) {
    return <p className="text-sm text-gray-600">{t("contact.phoneNotShared")}</p>;
  }

  const copy = async (number) => {
    try {
      await navigator.clipboard.writeText(number);
      setCopied(true);
    } catch {
      setCopied(false); // no clipboard access: the number is still shown to select
    }
  };

  const reveal = async () => {
    setLoading(true);
    setError("");
    try {
      const number = await revealPhone(type, listing.id);
      setPhone(number);
      await copy(number);
    } catch (err) {
      setError(getErrorMessage(err, t("contact.phoneError")));
    } finally {
      setLoading(false);
    }
  };

  if (phone) {
    return (
      <div className="rounded-xl border border-green-200 bg-green-50 p-4">
        <p className="text-sm text-gray-600">{t("contact.phoneLabel")}</p>
        <a href={`tel:${phone}`} className="mt-1 block select-all text-xl font-semibold text-green-800 hover:underline">
          {formatPhone(phone)}
        </a>
        <button
          type="button"
          onClick={() => copy(phone)}
          className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-green-800 hover:underline"
        >
          {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
          {copied ? t("contact.copied") : t("contact.copy")}
        </button>
        <span className="sr-only" aria-live="polite">{copied ? t("contact.copied") : ""}</span>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={loading}
        onClick={() => guard(reveal, { guestReason: t("contact.guestReason") })}
        className="flex w-full items-center justify-center gap-2 rounded-md bg-green-600 px-4 py-3 font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-60"
      >
        <Phone className="h-5 w-5" aria-hidden="true" />
        {loading ? t("contact.loading") : t("contact.showPhone")}
      </button>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
