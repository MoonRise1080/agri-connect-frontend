import React, { useState, useEffect } from "react";
import { MapPin, Mail, IdCard, User, Pencil, X, Save } from "lucide-react";
import axios from "axios";
import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import InputField from "../components/InputField.jsx";

const base_url = import.meta.env.VITE_BASE_API || "";
const API_BASE_URL = `${base_url}/api`;

export default function UserProfile() {
  const [user, setUser] = useState({
    name: "",
    email: "",
    nid: "",
    location: "",
  });
  const [form, setForm] = useState({ name: "", nid: "", location: "" });
  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const token = localStorage.getItem("token");

  useEffect(() => {
    axios
      .get(`${API_BASE_URL}/profile`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        setUser(res.data);
        setForm({
          name: res.data.name || "",
          nid: res.data.nid || "",
          location: res.data.location || "",
        });
      })
      .catch((err) => console.error(err));
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === "nid") {
      const onlyDigits = value.replace(/\D/g, "");
      setForm((prev) => ({ ...prev, nid: onlyDigits }));
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }

    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const validate = () => {
    const newErrors = {};

    if (!form.name || form.name.trim().length < 2) {
      newErrors.name = "Name must be at least 2 characters";
    }

    if (form.nid && form.nid.length !== 17) {
      newErrors.nid = "NID must be exactly 17 digits";
    }

    if (form.location && form.location.length > 500) {
      newErrors.location = "Location must be under 500 characters";
    }

    return newErrors;
  };

  const handleSave = async () => {
    const validationErrors = validate();

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setLoading(true);
    try {
      const res = await axios.put(`${API_BASE_URL}/profile/update`, form, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setUser(res.data.user);
      setEditMode(false);
    } catch (err) {
      if (err.response?.data) {
        const serverErrors = err.response.data;
        const mapped = {};

        Object.keys(serverErrors).forEach((key) => {
          mapped[key] = Array.isArray(serverErrors[key])
            ? serverErrors[key][0]
            : serverErrors[key];
        });

        setErrors(mapped);
      }
    } finally {
      setLoading(false);
    }
  };

  const initials = user.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "?";

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />

      <main className="flex-grow max-w-5xl mx-auto w-full px-4 py-10">
        <div className="bg-white rounded-2xl shadow-md p-6 md:p-8">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl bg-green-500 text-white flex items-center justify-center text-lg font-bold">
                {initials}
              </div>
              <div>
                <h2 className="text-xl font-bold">{user.name}</h2>
                <p className="text-sm text-gray-500">User Profile</p>
              </div>
            </div>

            {!editMode ? (
              <button
                onClick={() => setEditMode(true)}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm"
              >
                <Pencil size={16} /> Edit
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  onClick={handleSave}
                  disabled={loading}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm"
                >
                  {loading ? "Saving..." : "Save"}
                </button>
                <button
                  onClick={() => setEditMode(false)}
                  className="px-4 py-2 border rounded-lg text-sm"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          {/* VIEW MODE */}
          {!editMode && (
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              <InputField label="Name" value={user.name} disabled icon={User} />
              <InputField
                label="Email"
                value={user.email}
                disabled
                icon={Mail}
              />
              <InputField
                label="Location"
                value={user.location || "Not set"}
                disabled
                icon={MapPin}
              />
              <InputField
                label="NID"
                value={user.nid || "Not set"}
                disabled
                icon={IdCard}
              />
            </div>
          )}

          {/* EDIT MODE */}
          {editMode && (
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <InputField
                  label="Full Name"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  icon={User}
                />
                {errors.name && (
                  <p className="text-xs text-red-500 mt-1">{errors.name}</p>
                )}
              </div>

              <InputField
                label="Email"
                value={user.email}
                disabled
                icon={Mail}
              />

              <div>
                <InputField
                  label="Location"
                  name="location"
                  value={form.location}
                  onChange={handleChange}
                  icon={MapPin}
                />
                {errors.location && (
                  <p className="text-xs text-red-500 mt-1">{errors.location}</p>
                )}
              </div>

              <div>
                <InputField
                  label="NID (17 digits)"
                  name="nid"
                  value={form.nid}
                  onChange={handleChange}
                  icon={IdCard}
                />
                {errors.nid && (
                  <p className="text-xs text-red-500 mt-1">{errors.nid}</p>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
