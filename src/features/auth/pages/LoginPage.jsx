import { useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Ban } from "lucide-react";
import { useI18n } from "@/i18n/languageContext";
import LoginForm from "../components/LoginForm";
import BackToHomeLink from "../components/BackToHomeLink";
import { safeRedirect } from "../safeRedirect";

// Full-page login: used by RequireAuth and the 401 handler (`?redirect=`).
// `?suspended=1`: the apiClient just logged out a suspended account (FE-5.6).
// The Navbar's "Log In" button opens LoginPopover instead.
const Login = () => {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = safeRedirect(searchParams.get("redirect"));
  // ?forgot=1&email=… opens the reset-link step (used by "Request a new link" on the reset page)
  const [view, setView] = useState(searchParams.get("forgot") ? "forgot" : "login");
  const suspended = searchParams.get("suspended") === "1";

  return (
    <div className="relative flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-green-50 px-4 pb-4 pt-16">
      <BackToHomeLink />
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md bg-green-50 rounded-2xl shadow-lg p-6"
      >
        <h2 className="text-2xl font-bold text-center text-gray-800 mb-6">
          {view === "forgot" ? "Reset your password" : "Welcome Back"}
        </h2>

        {suspended && (
          <p
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
          >
            <Ban className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t("moderation.suspendedLoggedOut")}</span>
          </p>
        )}

        <LoginForm
          onSuccess={() => navigate(redirectTo, { replace: true })}
          initialView={view}
          initialEmail={searchParams.get("email") ?? ""}
          onViewChange={setView}
        />

        <p className="text-sm text-center text-gray-600 mt-4">
          Don’t have an account?{" "}
          <Link
            to={`/signup${redirectTo !== "/" ? `?redirect=${encodeURIComponent(redirectTo)}` : ""}`}
            className="text-green-700 font-semibold cursor-pointer hover:underline"
          >
            Sign Up
          </Link>
        </p>
      </motion.div>
    </div>
  );
};

export default Login;
