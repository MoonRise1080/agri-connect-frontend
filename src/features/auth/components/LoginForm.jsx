import { useState } from "react";
import { Mail, Lock } from "lucide-react";
import InputField from "@/components/InputField";
import { useAuth } from "@/context/authContext";
import { getErrorMessage } from "@/lib/apiClient";
import { login as loginRequest } from "../api";

/**
 * Logs the user in. `onSuccess` runs after the session is stored
 * (the navbar popover reloads the page, the /login page navigates to its redirect).
 */
export default function LoginForm({ onSuccess, submitLabel = "Log In" }) {
  const { login } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [resetNotice, setResetNotice] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email.trim() || !form.password) {
      setError("Please fill in all fields.");
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      // Passwords are sent exactly as typed (spaces are allowed)
      const { token, user } = await loginRequest(form.email.trim(), form.password);
      login(token, user);
      onSuccess?.();
    } catch (err) {
      setError(getErrorMessage(err, "Invalid email or password."));
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3" noValidate>
      <InputField
        label="Email"
        type="email"
        name="email"
        value={form.email}
        onChange={handleChange}
        icon={Mail}
      />
      <div className="space-y-1.5">
        <InputField
          label="Password"
          type={showPassword ? "text" : "password"}
          name="password"
          value={form.password}
          onChange={handleChange}
          icon={Lock}
        />
        <div className="flex items-center justify-between text-sm">
          <label className="flex cursor-pointer select-none items-center gap-1.5 text-gray-600">
            <input
              type="checkbox"
              checked={showPassword}
              onChange={(e) => setShowPassword(e.target.checked)}
              className="h-4 w-4 cursor-pointer accent-green-600"
            />
            Show password
          </label>
          {/* Placeholder until password reset is built (FE-1.4 / BE-1.8) */}
          <button
            type="button"
            onClick={() => setResetNotice(true)}
            className="font-semibold text-green-700 hover:underline"
          >
            Forgot Password?
          </button>
        </div>
        {resetNotice && (
          <p className="text-xs text-gray-500">Password reset is coming soon.</p>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full bg-green-600 text-white py-2 rounded-lg font-semibold hover:bg-brand-700 transition disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {submitting ? "Logging in..." : submitLabel}
      </button>
    </form>
  );
}
