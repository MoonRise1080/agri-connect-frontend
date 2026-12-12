import { useEffect, useRef, useState } from "react";
import { Camera } from "lucide-react";
import { useI18n } from "@/i18n/languageContext";
import { AVATAR } from "@/constants/profile";

/**
 * Optional profile picture (plan §1.1, AV1–AV5). Doesn't upload by itself:
 * `value` is `{ file, removed }` and the form uploads or removes on Save (Q10).
 * The backend crops to 400×400 (Q11), so there's no crop step here.
 */
export default function AvatarUpload({ currentUrl, value, onChange, error, disabled }) {
  const { t } = useI18n();
  const inputRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const [pickError, setPickError] = useState("");

  // Local preview of the picked file, released when it changes or on unmount
  useEffect(() => {
    if (!value.file) {
      setPreview(null);
      return undefined;
    }
    const url = URL.createObjectURL(value.file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [value.file]);

  const shown = preview ?? (value.removed ? null : currentUrl) ?? AVATAR.fallback;
  const hasPicture = Boolean(value.file) || (Boolean(currentUrl) && !value.removed);

  const pick = (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow picking the same file again
    if (!file) return;
    if (!AVATAR.types.includes(file.type)) {
      setPickError(t("profile.avatarType"));
      return;
    }
    if (file.size > AVATAR.maxBytes) {
      setPickError(t("profile.avatarSize"));
      return;
    }
    setPickError("");
    onChange({ file, removed: false });
  };

  const remove = () => {
    setPickError("");
    // A picked file goes back to the current picture; otherwise the current picture is removed on Save
    onChange(value.file ? { file: null, removed: false } : { file: null, removed: true });
  };

  const message = pickError || error;

  return (
    <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
      <div className="h-24 w-24 shrink-0 overflow-hidden rounded-full border-4 border-green-500 bg-gray-100">
        <img src={shown} alt={t("profile.avatarAlt")} className="h-full w-full object-cover" />
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={AVATAR.accept}
        className="hidden"
        onChange={pick}
        disabled={disabled}
        aria-label={t("profile.avatarChoose")}
      />
      <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-md bg-surface px-3 py-2 text-sm font-semibold text-green-700 ring-1 ring-inset ring-green-600 hover:bg-green-50 disabled:opacity-60"
        >
          <Camera className="h-4 w-4" />
          {hasPicture ? t("profile.avatarChange") : t("profile.avatarChoose")}
        </button>
        {hasPicture && (
          <button
            type="button"
            disabled={disabled}
            onClick={remove}
            className="rounded-md bg-surface px-3 py-2 text-sm font-semibold text-gray-700 ring-1 ring-inset ring-gray-400 hover:bg-gray-100 disabled:opacity-60"
          >
            {value.file ? t("profile.avatarUndo") : t("profile.avatarRemove")}
          </button>
        )}
      </div>
      {message ? (
        <p role="alert" className="text-sm font-medium text-red-700">
          {message}
        </p>
      ) : (
        <p className="text-sm text-gray-600">
          {value.removed ? t("profile.avatarWillRemove") : t("profile.avatarHint")}
        </p>
      )}
      </div>
    </div>
  );
}
