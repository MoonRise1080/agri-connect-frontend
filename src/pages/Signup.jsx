import React, { useState } from "react";
import InputField from "../components/InputField";
import { useNavigate } from "react-router-dom";
import { User, Mail, Lock, MailCheck } from "lucide-react";
import LoadingScreen from "../components/LoadingScreen";
import { motion, AnimatePresence } from "framer-motion";
import Snackbar from "../components/Snackbar";
import axios from "axios";

const base_url = import.meta.env.VITE_BASE_API;

const Signup = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    token: "",
  });
  const [step, setStep] = useState("create");

  const [snackbar, setSnackbar] = useState({
    show: false,
    header: "",
    message: "",
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleCreateAccount = async (e) => {
    e.preventDefault();

    const { name, email, password, confirmPassword } = form;

    if (
      !name.trim() ||
      !email.trim() ||
      !password.trim() ||
      !confirmPassword.trim()
    ) {
      setSnackbar({
        show: true,
        header: "Input Error",
        message: "All fields are required.",
      });
      return;
    }

    if (password !== confirmPassword) {
      setSnackbar({
        show: true,
        header: "Password Error",
        message: "Passwords do not match.",
      });
      return;
    }

    if (password.length < 8) {
      setSnackbar({
        show: true,
        header: "Password Error",
        message: "Password must be at least 8 characters long.",
      });
      return;
    }

    try {
      setStep("loading");

      const res = await axios.post(
        `${base_url}/api/register`,
        {
          name: name.trim(),
          email: email.trim(),
          password: password.trim(),
        },
        { withCredentials: true }
      );

      console.log("Account created:", res.data);

      setSnackbar({
        show: true,
        header: "Success",
        message: "Account created successfully!",
      });

      setTimeout(() => {
        navigate("/login");
      }, 2000);
    } catch (err) {
      console.error(err.response?.data);
      setStep("create");
      setSnackbar({
        show: true,
        header: "Signup Failed",
        message:
          err.response?.data?.message ||
          "Something went wrong, please try again.",
      });
    }
  };

  const handleConfirmEmail = (e) => {
    e.preventDefault();
    if (!form.token) {
      setSnackbar({
        show: true,
        header: "Token Error",
        message: "Please enter the confirmation token.",
      });
      return;
    }

    console.log("Email confirmed with token:", form.token);

    setStep("loading");

    setTimeout(() => {
      navigate("/login");
    }, 2000);
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-green-50 p-4">
      <AnimatePresence mode="wait">
        {step === "create" ? (
          <motion.div
            key="form"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -40 }}
            transition={{ duration: 0.5 }}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-lg"
          >
            <div className="w-full max-w-md bg-green-50 rounded-2xl shadow-lg p-6">
              <h2 className="text-2xl font-bold text-center text-gray-800 mb-6">
                Create an Account
              </h2>

              <form onSubmit={handleCreateAccount} className="space-y-4">
                <InputField
                  label="Name"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  icon={User}
                />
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
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  icon={Lock}
                />
                <InputField
                  label="Confirm Password"
                  type="password"
                  name="confirmPassword"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  icon={Lock}
                />

                <button
                  type="submit"
                  className="w-full bg-green-600 text-white py-2 rounded-lg font-semibold hover:bg-green-700 transition"
                >
                  Next
                </button>
              </form>

              <Snackbar
                show={snackbar.show}
                onClose={() => setSnackbar({ ...snackbar, show: false })}
                header={snackbar.header}
                message={snackbar.message}
              />
            </div>
          </motion.div>
        ) : step === "loading" ? (
          <LoadingScreen message="Creating account, please wait..." />
        ) : (
          <motion.div
            key="confirm"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -40 }}
            transition={{ duration: 0.5 }}
            className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-lg"
          >
            <div className="w-full max-w-md bg-green-50 rounded-2xl shadow-lg p-6">
              <h2 className="text-2xl font-bold text-center text-gray-800 mb-6">
                Confirm Your Email
              </h2>
              <p className="text-center text-gray-600 mb-4">
                A confirmation token has been sent to your email. Please check
                your inbox.
              </p>
              <form onSubmit={handleConfirmEmail} className="space-y-4">
                <InputField
                  label="Token"
                  name="token"
                  value={form.token}
                  onChange={handleChange}
                  required
                  icon={MailCheck}
                />
                <button
                  type="submit"
                  className="w-full bg-green-600 text-white py-2 rounded-lg font-semibold hover:bg-green-700 transition"
                >
                  Submit
                </button>
              </form>

              <Snackbar
                show={snackbar.show}
                onClose={() => setSnackbar({ ...snackbar, show: false })}
                header={snackbar.header}
                message={snackbar.message}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Signup;
