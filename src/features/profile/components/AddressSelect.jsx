import { useI18n } from "@/i18n/languageContext";
import useLocations from "../hooks/useLocations";
import ProfileField, { inputClass } from "./ProfileField";

/**
 * Division → district → upazila, plus the address line.
 * `value`: { division, district, upazila, address_line } (English names, as stored).
 * Changing a level clears the levels below it. Upazila is optional.
 * Names are shown in English for now (decision FQ8).
 */
export default function AddressSelect({ value, onChange, errors = {}, highlighted = [], disabled }) {
  const { t } = useI18n();
  const { divisions, loading, error: loadError, retry } = useLocations();

  const division = divisions.find((d) => d.name === value.division);
  const district = division?.districts.find((d) => d.name === value.district);

  const set = (patch) => onChange({ ...value, ...patch });
  const isHighlighted = (field) => highlighted.includes(field);
  const fieldProps = (field) => ({
    id: `profile-${field}`,
    error: errors[field],
    highlighted: isHighlighted(field),
    requiredLabel: t("profile.required"),
  });
  const selectProps = (field) => ({
    id: `profile-${field}`,
    className: inputClass,
    "aria-invalid": Boolean(errors[field]),
    "aria-describedby": errors[field] ? `profile-${field}-error` : undefined,
  });

  if (loadError) {
    return (
      <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700">
        {t("profile.locationsFailed")}{" "}
        <button type="button" onClick={retry} className="font-semibold underline">
          {t("profile.retry")}
        </button>
      </div>
    );
  }

  const placeholder = loading ? t("profile.loading") : t("profile.choose");

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
      <ProfileField label={t("profile.division")} {...fieldProps("division")}>
        <select
          {...selectProps("division")}
          value={value.division ?? ""}
          disabled={disabled || loading}
          onChange={(e) => set({ division: e.target.value, district: "", upazila: "" })}
        >
          <option value="">{placeholder}</option>
          {divisions.map((d) => (
            <option key={d.code} value={d.name}>
              {d.name}
            </option>
          ))}
        </select>
      </ProfileField>

      <ProfileField label={t("profile.district")} {...fieldProps("district")}>
        <select
          {...selectProps("district")}
          value={value.district ?? ""}
          disabled={disabled || !division}
          onChange={(e) => set({ district: e.target.value, upazila: "" })}
        >
          <option value="">{division ? t("profile.choose") : t("profile.chooseDivisionFirst")}</option>
          {division?.districts.map((d) => (
            <option key={d.code} value={d.name}>
              {d.name}
            </option>
          ))}
        </select>
      </ProfileField>

      <ProfileField
        label={t("profile.upazila")}
        optional
        optionalLabel={t("profile.optional")}
        {...fieldProps("upazila")}
      >
        <select
          {...selectProps("upazila")}
          value={value.upazila ?? ""}
          disabled={disabled || !district}
          onChange={(e) => set({ upazila: e.target.value })}
        >
          <option value="">{district ? t("profile.none") : t("profile.chooseDistrictFirst")}</option>
          {district?.upazilas.map((u) => (
            <option key={u.code} value={u.name}>
              {u.name}
            </option>
          ))}
        </select>
      </ProfileField>

      <div className="sm:col-span-2">
        <ProfileField label={t("profile.addressLine")} hint={t("profile.addressLineHint")} {...fieldProps("address_line")}>
          <input
            {...selectProps("address_line")}
            value={value.address_line ?? ""}
            maxLength={255}
            autoComplete="street-address"
            disabled={disabled}
            onChange={(e) => set({ address_line: e.target.value })}
          />
        </ProfileField>
      </div>
    </div>
  );
}
