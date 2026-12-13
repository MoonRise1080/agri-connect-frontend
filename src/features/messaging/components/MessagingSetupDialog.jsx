import { useState } from "react";
import { ShieldAlert } from "lucide-react";
import { getErrorMessage } from "@/lib/apiClient";
import { useI18n } from "@/i18n/languageContext";
import { PIN_MIN_LENGTH } from "@/constants/messaging";
import { errorCode } from "../api";
import { turnOnChat } from "../keyActions";
import { checkNewPin } from "../pinRules";
import KeysDialog from "./KeysDialog";
import SecretField from "./SecretField";

const TITLES = {
  afterListing: "messaging.setupTitleAfterListing",
  seller: "messaging.setupTitleSeller",
};

/**
 * First time: choose a recovery PIN and turn on chat (FE-3.2.4; E2, MQ1).
 * `reason`: undefined (buyer opening Messages / Chat), "seller" (the banner), "afterListing".
 * `onAlreadyOn()`: the server says chat is already on (another tab): switch to the PIN dialog.
 */
export default function MessagingSetupDialog({ userId, reason, onReady, onCancel, onAlreadyOn }) {
  const { t } = useI18n();
  const [pin, setPin] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const found = checkNewPin(pin, confirm, t);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    setError("");
    try {
      onReady(await turnOnChat(userId, pin));
    } catch (err) {
      if (errorCode(err) === "KEYS_EXIST") {
        onAlreadyOn();
        return;
      }
      setError(getErrorMessage(err, t("messaging.setupFailed")));
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeysDialog
      title={t(TITLES[reason] ?? "messaging.setupTitle")}
      description={t(reason ? "messaging.setupIntroSeller" : "messaging.setupIntro")}
      busy={busy}
      onClose={onCancel}
    >
      <form onSubmit={submit} noValidate className="mt-5 space-y-4">
        <p className="flex gap-2 rounded-md bg-harvest-100 px-3 py-2 text-sm text-harvest-700">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t("messaging.pinWarning")}</span>
        </p>
        <SecretField
          id="chat-pin"
          label={t("messaging.pin")}
          hint={t("messaging.pinHint").replace("{min}", PIN_MIN_LENGTH)}
          value={pin}
          onChange={setPin}
          error={errors.pin}
          show={show}
          autoFocus
          autoComplete="new-password"
        />
        <SecretField
          id="chat-pin-confirm"
          label={t("messaging.pinConfirm")}
          value={confirm}
          onChange={setConfirm}
          error={errors.confirm}
          show={show}
          autoComplete="new-password"
        />
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input type="checkbox" checked={show} onChange={(event) => setShow(event.target.checked)} className="h-4 w-4 accent-green-600" />
          {t("messaging.showPin")}
        </label>
        {error && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        {busy && <p className="text-sm text-gray-600">{t("messaging.slowNote")}</p>}
        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="rounded-md px-4 py-2 font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-60"
          >
            {t("messaging.notNow")}
          </button>
          <button
            type="submit"
            disabled={busy}
            className="rounded-md bg-green-600 px-4 py-2 font-medium text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {busy ? t("messaging.settingUp") : t("messaging.turnOn")}
          </button>
        </div>
      </form>
    </KeysDialog>
  );
}
