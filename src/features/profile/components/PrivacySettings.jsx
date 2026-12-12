import { useI18n } from "@/i18n/languageContext";

/** "Show my phone number on my listings" switch (`show_phone_on_listings`). */
export default function PrivacySettings({ checked, onChange, disabled }) {
  const { t } = useI18n();

  return (
    <div className="flex items-start justify-between gap-4 rounded-lg border border-gray-300 bg-gray-50 p-4">
      <div>
        <p id="profile-show-phone-label" className="text-sm font-medium text-gray-800">
          {t("profile.showPhone")}
        </p>
        <p className="mt-0.5 text-sm text-gray-600">{t("profile.showPhoneHint")}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby="profile-show-phone-label"
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:outline-none disabled:opacity-60 ${
          checked ? "bg-green-600" : "bg-gray-400"
        }`}
      >
        <span
          className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-5" : "translate-x-0.5"
          }`}
        />
      </button>
    </div>
  );
}
