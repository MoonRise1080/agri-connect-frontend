import { useI18n } from "@/i18n/languageContext";
import { PHONE_LOCAL_LENGTH, PHONE_PREFIX } from "@/constants/profile";
import ProfileField, { inputClass } from "./ProfileField";

/** "+8801712345678" → "1712345678" */
function toLocal(value) {
  return (value ?? "").replace(/^\+880/, "");
}

/** Keeps digits only, drops a typed or pasted 880 / leading 0, caps at 10 digits. */
function cleanLocal(raw) {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("880")) digits = digits.slice(3);
  if (digits.startsWith("0")) digits = digits.slice(1);
  return digits.slice(0, PHONE_LOCAL_LENGTH);
}

/**
 * Bangladeshi mobile number. `value` and `onChange` use the stored format
 * ("+8801XXXXXXXXX", or "" when empty); the user types only the part after +880.
 */
export default function PhoneInput({ value, onChange, error, highlighted, disabled }) {
  const { t } = useI18n();
  const id = "profile-phone";

  return (
    <ProfileField
      id={id}
      label={t("profile.phone")}
      hint={t("profile.phoneHint")}
      error={error}
      highlighted={highlighted}
      requiredLabel={t("profile.required")}
    >
      <div className="flex">
        <span className="inline-flex items-center rounded-l-lg border border-r-0 border-gray-400 bg-gray-100 px-3 font-medium text-gray-800">
          {PHONE_PREFIX}
        </span>
        <input
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="1712345678"
          value={toLocal(value)}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(e) => {
            const local = cleanLocal(e.target.value);
            onChange(local ? PHONE_PREFIX + local : "");
          }}
          className={`${inputClass} rounded-l-none`}
        />
      </div>
    </ProfileField>
  );
}
