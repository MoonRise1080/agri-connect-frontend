import React, { useState } from "react";
import InputField from "../components/InputField";
import { useNavigate } from "react-router-dom";
import { User, Mail, Lock, IdCard, MapPin } from "lucide-react";

const Signup = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    nid: "",
    address: "",
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    //setError(null);

    if (form.password !== form.confirmPassword) {
      alert("Passwords do not match!");
      return;
    }

    console.log("Form Data:", form);
    alert("Signup Successful");
    navigate("/");
  };
  return (
    <div className="flex items-center justify-center min-h-screen bg-green-100 p-4">
      <div className="w-full max-w-md bg-green-50 rounded-2xl shadow-lg p-6">
        <h2 className="text-2xl font-bold text-center text-gray-800 mb-6">
          Create an Account
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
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
            Sign Up
          </button>
        </form>
      </div>
    </div>
  );
};

export default Signup;
