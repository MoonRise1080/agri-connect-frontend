import { useEffect, useState } from "react";
import { ShieldAlert } from "lucide-react";
import { getErrorMessage } from "@/lib/apiClient";
import { formatDateTime } from "@/lib/format";
import { useI18n } from "@/i18n/languageContext";
import { PIN_MIN_LENGTH } from "@/constants/messaging";
import { errorCode, getKeyBackupParams } from "../api";
import { resetChat, unlockChat } from "../keyActions";
import { checkNewPin, isPlausiblePin } from "../pinRules";
import KeysDialog from "./KeysDialog";
import SecretField from "./SecretField";

/**
 * New browser or after logout: enter the recovery PIN (FE-3.2.4; E2, MQ1). Wrong PINs are counted
 * by the server: after 5 the backup is locked for a while (423 + `locked_until`).
 * "Forgot PIN?" switches to resetting chat (new keys, new PIN, account password; E12): past
 * messages can't be read any more.
 * `onNotOn()`: the server says chat isn't on (yet): switch to the setup dialog.
 */
export default function UnlockMessagesDialog({ userId, onReady, onCancel, onNotOn }) {
  const { t, lang } = useI18n();
  const [view, setView] = useState("unlock"); // "unlock" | "reset"
  const [params, setParams] = useState(null); // { kdf_salt, kdf_params, locked_until }
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [lockedUntil, setLockedUntil] = useState(null);
  const [pin, setPin] = useState("");
  const [confirm, setConfirm] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // The salt and PBKDF2 settings for this user's backup, and whether it is locked.
  useEffect(() => {
    let alive = true;
    getKeyBackupParams()
      .then((data) => {
        if (!alive) return;
        setParams(data);
        setLockedUntil(data.locked_until);
        setLoadFailed(false);
      })
      .catch((err) => {
        if (!alive) return;
        if (errorCode(err) === "CHAT_NOT_ENABLED") onNotOn();
        else setLoadFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [attempt, onNotOn]);

  const locked = Boolean(lockedUntil) && new Date(lockedUntil) > new Date();

  const switchView = (next) => {
    setView(next);
    setPin("");
    setConfirm("");
    setPassword("");
    setErrors({});
    setError("");
  };

  const unlock = async (event) => {
    event.preventDefault();
    if (!isPlausiblePin(pin)) {
      setErrors({ pin: t("messaging.pinTooShort").replace("{min}", PIN_MIN_LENGTH) });
      return;
    }
    setBusy(true);
    setErrors({});
    setError("");
    try {
      onReady(await unlockChat(userId, pin, params));
    } catch (err) {
      const data = err?.response?.data ?? {};
      switch (errorCode(err)) {
        case "WRONG_PIN":
          setPin("");
          setErrors({
            pin:
              data.attempts_left === 1
                ? t("messaging.wrongPinLast")
                : t("messaging.wrongPin").replace("{count}", data.attempts_left),
          });
          break;
        case "BACKUP_LOCKED":
          setPin("");
          setLockedUntil(data.locked_until);
          break;
        case "CHAT_NOT_ENABLED":
          onNotOn();
          break;
        default:
          setError(getErrorMessage(err, t("messaging.unlockFailed")));
      }
    } finally {
      setBusy(false);
    }
  };

  const reset = async (event) => {
    event.preventDefault();
    const found = checkNewPin(pin, confirm, t);
    if (!password) found.password = t("messaging.passwordRequired");
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    setError("");
    try {
      onReady(await resetChat(userId, pin, password));
    } catch (err) {
      switch (errorCode(err)) {
        case "WRONG_PASSWORD":
          setErrors({ password: t("messaging.wrongPassword") });
          break;
        case "CHAT_NOT_ENABLED":
          onNotOn();
          break;
        default:
          setError(getErrorMessage(err, t("messaging.resetFailed")));
      }
    } finally {
      setBusy(false);
    }
  };

  const showPinBox = (
    <label className="flex items-center gap-2 text-sm text-gray-700">
      <input type="checkbox" checked={show} onChange={(event) => setShow(event.target.checked)} className="h-4 w-4 accent-green-600" />
      {t("messaging.showPin")}
    </label>
  );

  const errorBox = error && (
    <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
      {error}
    </p>
  );

  const cancelButton = (
    <button
      type="button"
      onClick={onCancel}
      disabled={busy}
      className="rounded-md px-4 py-2 font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-60"
    >
      {t("messaging.cancel")}
    </button>
  );

  if (view === "reset") {
    return (
      <KeysDialog title={t("messaging.resetTitle")} busy={busy} onClose={onCancel}>
        <form onSubmit={reset} noValidate className="mt-5 space-y-4">
          <p className="flex gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t("messaging.resetWarning")}</span>
          </p>
          <SecretField
            id="chat-new-pin"
            label={t("messaging.newPin")}
            hint={t("messaging.pinHint").replace("{min}", PIN_MIN_LENGTH)}
            value={pin}
            onChange={setPin}
            error={errors.pin}
            show={show}
            autoFocus
            autoComplete="new-password"
          />
          <SecretField
            id="chat-new-pin-confirm"
            label={t("messaging.pinConfirm")}
            value={confirm}
            onChange={setConfirm}
            error={errors.confirm}
            show={show}
            autoComplete="new-password"
          />
          {showPinBox}
          <SecretField
            id="chat-reset-password"
            label={t("messaging.password")}
            hint={t("messaging.passwordHint")}
            value={password}
            onChange={setPassword}
            error={errors.password}
            pin={false}
            autoComplete="current-password"
          />
          {errorBox}
          {busy && <p className="text-sm text-gray-600">{t("messaging.slowNote")}</p>}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => switchView("unlock")}
              disabled={busy}
              className="text-sm font-medium text-green-700 hover:underline disabled:opacity-60"
            >
              {t("messaging.backToUnlock")}
            </button>
            <div className="flex gap-3">
              {cancelButton}
              <button
                type="submit"
                disabled={busy}
                className="rounded-md bg-danger-600 px-4 py-2 font-medium text-white hover:bg-danger-700 disabled:opacity-60"
              >
                {busy ? t("messaging.resetting") : t("messaging.resetAction")}
              </button>
            </div>
          </div>
        </form>
      </KeysDialog>
    );
  }

  return (
    <KeysDialog title={t("messaging.unlockTitle")} description={t("messaging.unlockIntro")} busy={busy} onClose={onCancel}>
      {loadFailed ? (
        <div className="mt-5 space-y-4">
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {t("messaging.loadFailed")}
          </p>
          <div className="flex justify-end gap-3">
            {cancelButton}
            <button
              type="button"
              onClick={() => setAttempt((n) => n + 1)}
              className="rounded-md bg-green-600 px-4 py-2 font-medium text-white hover:bg-brand-700"
            >
              {t("messaging.retry")}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={unlock} noValidate className="mt-5 space-y-4">
          {locked && (
            <p role="alert" className="rounded-md bg-harvest-100 px-3 py-2 text-sm text-harvest-700">
              {t("messaging.locked").replace("{time}", formatDateTime(lockedUntil, lang))}
            </p>
          )}
          <SecretField
            id="chat-unlock-pin"
            label={t("messaging.pin")}
            value={pin}
            onChange={setPin}
            error={errors.pin}
            show={show}
            autoFocus
            autoComplete="current-password"
          />
          {showPinBox}
          {errorBox}
          {busy && <p className="text-sm text-gray-600">{t("messaging.slowNote")}</p>}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => switchView("reset")}
              disabled={busy}
              className="text-sm font-medium text-green-700 hover:underline disabled:opacity-60"
            >
              {t("messaging.forgotPin")}
            </button>
            <div className="flex gap-3">
              {cancelButton}
              <button
                type="submit"
                disabled={busy || locked || !params}
                className="rounded-md bg-green-600 px-4 py-2 font-medium text-white hover:bg-brand-700 disabled:opacity-60"
              >
                {busy ? t("messaging.unlocking") : t("messaging.unlock")}
              </button>
            </div>
          </div>
        </form>
      )}
    </KeysDialog>
  );
}
