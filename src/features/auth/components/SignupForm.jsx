import { useState } from "react";
import { User, Mail, Lock } from "lucide-react";
import InputField from "@/components/InputField";
import { useAuth } from "@/context/authContext";
import { getErrorMessage } from "@/lib/apiClient";
import { register } from "../api";

const EMPTY_FORM = { name: "", email: "", password: "", confirmPassword: "" };

/**
 * Creates an account and logs the new user in.
 * `onSuccess` runs after the session is stored (the dialog reloads the page,
 * the /signup page navigates to its redirect target).
 */
export default function SignupForm({ onSuccess }) {
  const { login } = useAuth();
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { name, email, password, confirmPassword } = form;

    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      setError("All fields are required.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      // Passwords are sent exactly as typed (spaces are allowed)
      const { token, user } = await register({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      login(token, user);
      onSuccess?.();
    } catch (err) {
      setError(getErrorMessage(err, "Something went wrong, please try again."));
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <InputField label="Name" name="name" value={form.name} onChange={handleChange} icon={User} />
      <InputField
        label="Email"
        type="email"
        name="email"
        value={form.email}
        onChange={handleChange}
        icon={Mail}
      />
      <InputField
        label="Password"
        type={showPassword ? "text" : "password"}
        name="password"
        value={form.password}
        onChange={handleChange}
        icon={Lock}
      />
      <div className="space-y-1.5">
        <InputField
          label="Confirm Password"
          type={showPassword ? "text" : "password"}
          name="confirmPassword"
          value={form.confirmPassword}
          onChange={handleChange}
          icon={Lock}
        />
        {/* One toggle for both password fields */}
        <label className="flex w-fit cursor-pointer select-none items-center gap-1.5 text-sm text-gray-600">
          <input
            type="checkbox"
            checked={showPassword}
            onChange={(e) => setShowPassword(e.target.checked)}
            className="h-4 w-4 cursor-pointer accent-green-600"
          />
          Show password
        </label>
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
        {submitting ? "Signing up..." : "Sign Up"}
      </button>
    </form>
  );
}
