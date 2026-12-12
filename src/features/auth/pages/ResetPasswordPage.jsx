import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { CheckCircle2, Lock, Mail } from "lucide-react";
import InputField from "@/components/InputField";
import { useAuth } from "@/context/authContext";
import { useI18n } from "@/i18n/languageContext";
import { getErrorMessage } from "@/lib/apiClient";
import { clearSession, getToken } from "@/lib/session";
import { resetPassword } from "../api";
import BackToHomeLink from "../components/BackToHomeLink";

const MIN_PASSWORD = 8; // same as RegisterRequest / ResetPasswordRequest

/**
 * /reset-password?token=…&email=… : the page the reset email links to (FE-1.4.4).
 * After a successful reset the user logs in again (decision Q9); every older login
 * has ended (Q8), so a session stored in this browser is cleared too.
 */
export default function ResetPasswordPage() {
  const { t } = useI18n();
  const { refreshUser } = useAuth();
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const email = params.get("email") ?? "";

  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [linkInvalid, setLinkInvalid] = useState(!token || !email);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const newLinkPath = `/login?forgot=1${email ? `&email=${encodeURIComponent(email)}` : ""}`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < MIN_PASSWORD) {
      setError(t("auth.passwordMin"));
      return;
    }
    if (password !== confirmation) {
      setError(t("auth.passwordMismatch"));
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      await resetPassword({ email, token, password, password_confirmation: confirmation });
      if (getToken()) {
        clearSession();
        await refreshUser();
      }
      setDone(true);
    } catch (err) {
      const errors = err?.response?.status === 422 ? err.response.data?.errors : null;
      if (errors?.token || errors?.email) setLinkInvalid(true);
      setError(getErrorMessage(err, t("auth.resetFailed")));
    } finally {
      setSubmitting(false);
    }
  };

  let content;
  if (done) {
    content = (
      <div className="space-y-4 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-green-600" aria-hidden="true" />
        <p role="status" className="text-gray-800">{t("auth.resetDone")}</p>
        <Link
          to="/login"
          className="block w-full rounded-lg bg-green-600 py-2 font-semibold text-white transition hover:bg-brand-700"
        >
          {t("auth.goToLogin")}
        </Link>
      </div>
    );
  } else if (linkInvalid) {
    content = (
      <div className="space-y-4">
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error || t("auth.resetLinkInvalid")}
        </p>
        <Link
          to={newLinkPath}
          className="block w-full rounded-lg bg-green-600 py-2 text-center font-semibold text-white transition hover:bg-brand-700"
        >
          {t("auth.requestNewLink")}
        </Link>
      </div>
    );
  } else {
    content = (
      <form onSubmit={handleSubmit} className="space-y-3" noValidate>
        <InputField label={t("auth.email")} type="email" name="email" value={email} disabled icon={Mail} />
        <InputField
          label={t("auth.newPassword")}
          type={showPassword ? "text" : "password"}
          name="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          icon={Lock}
        />
        <InputField
          label={t("auth.confirmPassword")}
          type={showPassword ? "text" : "password"}
          name="password_confirmation"
          value={confirmation}
          onChange={(e) => setConfirmation(e.target.value)}
          icon={Lock}
        />
        <label className="flex cursor-pointer select-none items-center gap-1.5 text-sm text-gray-600">
          <input
            type="checkbox"
            checked={showPassword}
            onChange={(e) => setShowPassword(e.target.checked)}
            className="h-4 w-4 cursor-pointer accent-green-600"
          />
          {t("auth.showPassword")}
        </label>
        <p className="text-xs text-gray-600">{t("auth.passwordHint")}</p>
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-green-600 py-2 font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? t("auth.saving") : t("auth.setNewPassword")}
        </button>
      </form>
    );
  }

  // Same look as the /login page
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-green-50 px-4 pb-4 pt-16">
      <BackToHomeLink />
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md rounded-2xl bg-green-50 p-6 shadow-lg"
      >
        <h2 className="mb-6 text-center text-2xl font-bold text-gray-800">{t("auth.resetTitle")}</h2>
        {content}
        {!done && (
          <p className="mt-4 text-center text-sm text-gray-600">
            <Link to="/login" className="font-semibold text-green-700 hover:underline">
              {t("auth.backToLogin")}
            </Link>
          </p>
        )}
      </motion.div>
    </div>
  );
}
