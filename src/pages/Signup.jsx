import React, { useState } from "react";
import InputField from "../components/InputField";
import { useNavigate } from "react-router-dom";
import { User, Mail, Lock, IdCard, MapPin, MailCheck } from "lucide-react"; // Added MailCheck

const Signup = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    nid: "",
    address: "",
    token: "",
  });
  const [step, setStep] = useState("create");

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleCreateAccount = (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      alert("Passwords do not match!");
      return;
    }
    console.log("Account created:", form);
    // Simulate sending confirmation email
    setStep("confirm");
  };

  const handleConfirmEmail = (e) => {
    e.preventDefault();
    if (!form.token) {
      alert("Please enter the confirmation token.");
      return;
    }
    console.log("Email confirmed with token:", form.token);
    // Simulate successful confirmation
    alert("Email confirmed!");
    navigate("/");
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-green-100 p-4">
      {step === "create" ? ( // Fixed: use isSubmitted state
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
              required
              icon={User}
            />

            <InputField
              label="Email"
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              required
              icon={Mail}
            />

            <InputField
              label="Password"
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              required
              icon={Lock}
            />

            <InputField
              label="Confirm Password"
              type="password"
              name="confirmPassword"
              value={form.confirmPassword}
              onChange={handleChange}
              required
              icon={Lock}
            />

            <InputField
              label="NID"
              name="nid"
              value={form.nid}
              onChange={handleChange}
              required
              icon={IdCard}
            />

            <InputField
              label="Location / Address"
              name="address"
              value={form.address}
              onChange={handleChange}
              required
              textarea
              icon={MapPin}
            />

            <button
              type="submit"
              className="w-full bg-green-600 text-white py-2 rounded-lg font-semibold hover:bg-green-700 transition"
            >
              Next
            </button>
          </form>
        </div>
      ) : (
        <div className="w-full max-w-md bg-green-50 rounded-2xl shadow-lg p-6">
          <h2 className="text-2xl font-bold text-center text-gray-800 mb-6">
            Confirm Your Email
          </h2>
          <p className="text-center text-gray-600 mb-4">
            A confirmation token has been sent to your email. Please check your
            inbox.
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
        </div>
      )}
    </div>
  );
};

export default Signup;
