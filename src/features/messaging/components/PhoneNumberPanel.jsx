import { useEffect, useState } from "react";
import { Check, Copy, X } from "lucide-react";
import { useI18n } from "@/i18n/languageContext";

/** "+8801712345678" → "+880 1712-345678" */
function formatPhone(phone) {
  const match = /^\+880(\d{4})(\d{6})$/.exec(phone ?? "");
  return match ? `+880 ${match[1]}-${match[2]}` : phone;
}

/**
 * The seller's revealed number (FE-3.1.4): copied to the clipboard at once ("Number copied"), and
 * shown to select or call (`tel:` link, useful on phones). Without clipboard access (non-HTTPS,
 * older browsers) the number is still there to select by hand.
 */
export default function PhoneNumberPanel({ phone, onClose }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(phone);
      setCopied(true);
    } catch {
      setCopied(false); // no clipboard here: the number stays on screen to select
    }
  };

  useEffect(() => {
    let active = true;
    navigator.clipboard
      ?.writeText(phone)
      .then(() => active && setCopied(true))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [phone]);

  return (
    <div className="relative rounded-xl border border-green-200 bg-green-50 p-4 text-left">
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label={t("contact.hidePhone")}
          className="absolute right-2 top-2 rounded p-1 text-gray-500 hover:bg-green-100 hover:text-gray-800"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
      <p className="text-sm text-gray-600">{t("contact.phoneLabel")}</p>
      <a href={`tel:${phone}`} className="mt-1 block select-all text-xl font-semibold text-green-800 hover:underline">
        {formatPhone(phone)}
      </a>
      <button
        type="button"
        onClick={copy}
        className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-green-800 hover:underline"
      >
        {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
        {copied ? t("contact.copied") : t("contact.copy")}
      </button>
      <span className="sr-only" aria-live="polite">
        {copied ? t("contact.copied") : ""}
      </span>
    </div>
  );
}
