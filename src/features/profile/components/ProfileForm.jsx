import { useRef, useState } from "react";
import Button from "@/components/Button";
import { useAuth } from "@/context/authContext";
import { useI18n } from "@/i18n/languageContext";
import { getErrorMessage } from "@/lib/apiClient";
import { NID_LENGTHS, PHONE_PATTERN } from "@/constants/profile";
import { removeAvatar, updateProfile, uploadAvatar } from "../api";
import AvatarUpload from "./AvatarUpload";
import PhoneInput from "./PhoneInput";
import NidInput from "./NidInput";
import AddressSelect from "./AddressSelect";
import PrivacySettings from "./PrivacySettings";

/** One titled group of the form: title and description on the left, fields on the right (stacked on mobile). */
function FormSection({ title, description, children }) {
  return (
    <section className="grid grid-cols-1 gap-4 border-b border-gray-200 py-7 first:pt-0 md:grid-cols-3 md:gap-8">
      <div>
        <h2 className="text-base font-semibold text-gray-900">{title}</h2>
        <p className="mt-1 text-sm text-gray-600">{description}</p>
      </div>
      <div className="space-y-5 md:col-span-2">{children}</div>
    </section>
  );
}

/** First message per field from a 422 `errors` object. */
function fieldErrors(error) {
  const errors = error?.response?.status === 422 ? error.response.data?.errors : null;
  if (!errors) return null;
  return Object.fromEntries(Object.entries(errors).map(([field, messages]) => [field, [].concat(messages)[0]]));
}

/**
 * Edits the logged-in user's profile (FE-1.1.7). Used by the profile page and the
 * completion page. `highlight`: missing fields to mark (e.g. `missingFields` from useAuth).
 *
 * Save: PUT /profile, then the avatar upload or removal. If the avatar step fails,
 * the form stays open with the error on the avatar; the fields aren't sent again.
 */
export default function ProfileForm({ user, highlight = [], onSaved, onCancel, submitLabel }) {
  const { t } = useI18n();
  const { refreshUser } = useAuth();

  const [phone, setPhone] = useState(user.phone ?? "");
  const [nid, setNid] = useState("");
  const [address, setAddress] = useState({
    division: user.division ?? "",
    district: user.district ?? "",
    upazila: user.upazila ?? "",
    address_line: user.address_line ?? "",
  });
  const [showPhone, setShowPhone] = useState(Boolean(user.show_phone_on_listings));
  const [avatar, setAvatar] = useState({ file: null, removed: false });

  // The user as last returned by the API in this form (NID and avatar state after a partial save)
  const [current, setCurrent] = useState(user);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const savedPayload = useRef(null);

  const isMissing = (field, filled) => highlight.includes(field) && !filled;

  const validate = () => {
    const found = {};
    if (phone && !PHONE_PATTERN.test(phone)) found.phone = t("profile.phoneInvalid");
    if (!current.has_nid && nid && !NID_LENGTHS.includes(nid.length)) found.nid = t("profile.nidInvalid");
    if (address.division && !address.district) found.district = t("profile.districtRequired");
    return found;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    setFormError("");
    if (Object.keys(found).length) return;

    setSaving(true);
    let latest = current;
    try {
      const payload = {
        phone,
        ...address,
        show_phone_on_listings: showPhone,
        ...(!current.has_nid && nid ? { nid } : {}),
      };
      const key = JSON.stringify(payload);
      if (key !== savedPayload.current) {
        try {
          latest = await updateProfile(payload);
          savedPayload.current = key;
          setCurrent(latest);
          setNid("");
        } catch (err) {
          const byField = fieldErrors(err);
          setErrors(byField ?? {});
          // Field errors show under their fields; anything else goes under the form
          if (!byField) setFormError(getErrorMessage(err, t("profile.saveFailed")));
          return;
        }
      }

      try {
        if (avatar.file) latest = await uploadAvatar(avatar.file);
        else if (avatar.removed && latest.avatar_url) latest = await removeAvatar();
        setAvatar({ file: null, removed: false });
        setCurrent(latest);
      } catch (err) {
        setErrors({ avatar: fieldErrors(err)?.avatar ?? getErrorMessage(err, t("profile.avatarFailed")) });
        return;
      }

      await refreshUser();
      onSaved?.(latest);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <FormSection title={t("profile.sectionPhoto")} description={t("profile.sectionPhotoHint")}>
        <AvatarUpload
          currentUrl={current.avatar_url}
          value={avatar}
          onChange={setAvatar}
          error={errors.avatar}
          disabled={saving}
        />
      </FormSection>

      <FormSection title={t("profile.sectionIdentity")} description={t("profile.sectionIdentityHint")}>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <PhoneInput
          value={phone}
          onChange={setPhone}
          error={errors.phone}
          highlighted={isMissing("phone", phone)}
          disabled={saving}
        />
        <NidInput
          hasNid={current.has_nid}
          nidMasked={current.nid_masked}
          value={nid}
          onChange={setNid}
          error={errors.nid}
          highlighted={isMissing("nid", nid)}
          disabled={saving}
        />
        </div>
      </FormSection>

      <FormSection title={t("profile.sectionAddress")} description={t("profile.sectionAddressHint")}>
        <AddressSelect
        value={address}
        onChange={setAddress}
        errors={errors}
        highlighted={["division", "district", "address_line"].filter((f) => isMissing(f, address[f]))}
        disabled={saving}
        />
      </FormSection>

      <FormSection title={t("profile.sectionPrivacy")} description={t("profile.sectionPrivacyHint")}>
        <PrivacySettings checked={showPhone} onChange={setShowPhone} disabled={saving} />
      </FormSection>

      {formError && (
        <p role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700">
          {formError}
        </p>
      )}

      <div className="flex justify-end gap-3 pt-6">
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel} disabled={saving}>
            {t("profile.cancel")}
          </Button>
        )}
        <Button type="submit" disabled={saving}>
          {saving ? t("profile.saving") : (submitLabel ?? t("profile.save"))}
        </Button>
      </div>
    </form>
  );
}
