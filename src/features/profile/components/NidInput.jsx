import { useI18n } from "@/i18n/languageContext";
import { NID_LENGTHS } from "@/constants/profile";
import ProfileField, { inputClass } from "./ProfileField";

const MAX_LENGTH = Math.max(...NID_LENGTHS);

/**
 * National ID. The API never returns the full number (BE-1.2): once saved
 * (`hasNid`) it shows `nidMasked` read-only, because it can't be changed (decision Q3).
 */
export default function NidInput({ hasNid, nidMasked, value, onChange, error, highlighted, disabled }) {
  const { t } = useI18n();
  const id = "profile-nid";

  if (hasNid) {
    return (
      <ProfileField id={id} label={t("profile.nid")} hint={t("profile.nidLocked")}>
        <input id={id} value={nidMasked ?? ""} disabled readOnly className={inputClass} />
      </ProfileField>
    );
  }

  return (
    <ProfileField
      id={id}
      label={t("profile.nid")}
      hint={t("profile.nidHint")}
      error={error}
      highlighted={highlighted}
      requiredLabel={t("profile.required")}
    >
      <input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        placeholder={t("profile.nidPlaceholder")}
        value={value}
        disabled={disabled}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, MAX_LENGTH))}
        className={inputClass}
      />
    </ProfileField>
  );
}
