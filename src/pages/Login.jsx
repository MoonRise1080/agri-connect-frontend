import React, { useState } from "react";
import InputField from "../components/InputField";
import { useNavigate } from "react-router-dom";
import { Mail, Lock } from "lucide-react";
import Snackbar from "../components/Snackbar";
import LoadingScreen from "../components/LoadingScreen";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";

const base_url = import.meta.env.VITE_BASE_API;


const Login = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });


  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [snackbar, setSnackbar] = useState({
    show: false,
    header: "",
    message: "",
  });


  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    if (!formData.email.trim() || !formData.password.trim()) {
      setSnackbar({
        show: true,
        header: "Input Error",
        message: "Please fill in all fields.",
      });
      return;
    }

    try {
      setLoading(true);

      const res = await axios.post(
        `${base_url}/api/login`,
        {
          email: formData.email.trim(),
          password: formData.password.trim(),
        },
        { withCredentials: true }
      );

      console.log("Login successful:", res.data);

      // Save token & user
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("userId", res.data.user.id); // 👈 store userId
      localStorage.setItem("loggedIn", "true");

      setSnackbar({
        show: true,
        header: "Success",
        message: "Login successful!",
      });

      setTimeout(() => {
        navigate("/");
      }, 1500);
    } catch (err) {
      console.error(err.response?.data);
      setSnackbar({
        show: true,
        header: "Login Failed",
        message:
          err.response?.data?.error ||
          err.response?.data?.message ||
          "Invalid email or password.",
      });

    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = () => {
    setSnackbar({
      show: true,
      header: "Coming Soon",
      message: "Forgot Password feature will be added soon.",
    });
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-green-50 p-4">
      <AnimatePresence mode="wait">
        {loading ? (
          <LoadingScreen message="Logging you in, please wait..." />
        ) : (
          <motion.div
            key="loginForm"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -40 }}
            transition={{ duration: 0.5 }}
            className="w-full max-w-md bg-green-50 rounded-2xl shadow-lg p-6"
          >
            <h2 className="text-2xl font-bold text-center text-gray-800 mb-6">
              Welcome Back
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <InputField
                label="Email"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                icon={Mail}
              />

              <InputField
                label="Password"
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                required
                icon={Lock}
              />

              <button
                type="submit"
                className="w-full bg-green-600 text-white py-2 rounded-lg font-semibold hover:bg-green-700 transition"
              >
                Login
              </button>
            </form>

            <p className="text-sm text-center text-gray-600 mt-4">
              Don’t have an account?{" "}
              <span
                onClick={() => navigate("/signup")}
                className="text-green-700 font-semibold cursor-pointer hover:underline"
              >
                Sign Up
              </span>
            </p>

            <button
              type="button"
              onClick={handleForgotPassword}
              className="text-sm text-gray-500 font-semibold hover:underline w-full mt-2"
            >
              Forgot Password?
            </button>

            <Snackbar
              show={snackbar.show}
              onClose={() => setSnackbar({ ...snackbar, show: false })}
              header={snackbar.header}
              message={snackbar.message}
            />
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default Login;
