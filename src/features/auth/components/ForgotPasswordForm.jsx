import { useState } from "react";
import { ArrowLeft, Mail, MailCheck } from "lucide-react";
import InputField from "@/components/InputField";
import { useI18n } from "@/i18n/languageContext";
import { getErrorMessage } from "@/lib/apiClient";
import { forgotPassword } from "../api";

/**
 * "Reset your password" step (FE-1.4.3, decision FQ5: shown in place of the login form).
 * The API answers the same for every email, so the confirmation never says whether an account exists.
 */
export default function ForgotPasswordForm({ initialEmail = "", onBack }) {
  const { t } = useI18n();
  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState("");
  const [sentMessage, setSentMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setError(t("auth.emailRequired"));
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const data = await forgotPassword(email.trim());
      setSentMessage(data.message ?? t("auth.resetLinkSent"));
    } catch (err) {
      setError(getErrorMessage(err, t("auth.resetLinkFailed")));
    } finally {
      setSubmitting(false);
    }
  };

  const backButton = (
    <button
      type="button"
      onClick={onBack}
      className="inline-flex items-center gap-1 text-sm font-semibold text-green-700 hover:underline"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      {t("auth.backToLogin")}
    </button>
  );

  if (sentMessage) {
    return (
      <div className="space-y-3">
        <p role="status" className="flex gap-2 rounded-lg border border-green-200 bg-surface p-3 text-sm text-gray-800">
          <MailCheck className="h-5 w-5 shrink-0 text-green-600" aria-hidden="true" />
          <span>
            {sentMessage} {t("auth.resetLinkHint")}
          </span>
        </p>
        {backButton}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3" noValidate>
      <p className="text-sm text-gray-700">{t("auth.forgotIntro")}</p>
      <InputField
        label={t("auth.email")}
        type="email"
        name="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        icon={Mail}
      />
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
        {submitting ? t("auth.sending") : t("auth.sendResetLink")}
      </button>
      {backButton}
    </form>
  );
}
