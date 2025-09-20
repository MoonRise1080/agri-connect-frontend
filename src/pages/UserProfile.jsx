
import React, { useState, useEffect } from "react";
import { MapPin, Mail, IdCard } from "lucide-react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import InputField from "../components/InputField.jsx";
import Button from "../components/Button.jsx";

const base_url = import.meta.env.VITE_BASE_API || "";
const API_BASE_URL = `${base_url}/api`;


export default function UserProfile() {
  const [user, setUser] = useState({
    name: "",
    email: "",

    nid: "",
    location: "",
  });
  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const token = localStorage.getItem("token");

  // Load user profile
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await axios.get(`${API_BASE_URL}/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setUser(res.data);
      } catch (err) {
        console.error("Failed to load profile:", err);
      }
    };
    fetchProfile();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setUser((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const res = await axios.put(
        `${API_BASE_URL}/profile/update`,
        {
          nid: user.nid,
          location: user.location,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      setUser(res.data.user);
      setEditMode(false);
      console.log("Profile updated successfully.");
    } catch (err) {
      console.error("Failed to update profile:", err);
    } finally {
      setLoading(false);

    }
  };

  return (
    <div className="min-h-screen bg-green-50">

      <Navbar />

      <main className="max-w-6xl mx-auto py-12 px-6 space-y-12 bg-gradient-to-br from-blue-50 to-green-50">
        {/* Badge */}
        <div className="flex justify-center mb-6">
          <div className="inline-flex items-center bg-green-100 text-green-800 px-4 py-2 rounded-full text-sm font-medium mb-6">
            <span className="mr-2">👤</span>
            Farmer Profile
          </div>
        </div>

        {/* Profile Header */}
        <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-6 rounded-lg border border-green-200">
          <div className="flex flex-col items-center gap-6">
            {/* Avatar */}
            <div className="flex flex-col items-center space-y-2 mb-4">
              <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-green-500">
                <img
                  src={"/image/user-avater.png"}
                  alt="avatar"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* User Info */}
            <div className="flex-1 text-center">
              <h1 className="text-2xl font-semibold text-green-800 mb-2">
                {user.name}
              </h1>
              <div className="flex flex-col sm:flex-row gap-4 mb-3 justify-center">
                <div className="flex items-center gap-2 text-green-700">
                  <Mail className="h-4 w-4" />
                  <span>{user.email}</span>
                </div>
                <div className="flex items-center gap-2 text-green-700">
                  <MapPin className="h-4 w-4" />
                  <span>{user.location}</span>
                </div>
                <div className="flex items-center gap-2 text-green-700">
                  <IdCard className="h-4 w-4" />
                  <span>{user.nid}</span>
                </div>
              </div>

              {/* Buttons */}
              <div className="mt-4 flex gap-4 justify-center">
                {!editMode ? (
                  <Button variant="primary" onClick={() => setEditMode(true)}>
                    Edit Profile
                  </Button>
                ) : (
                  <>
                    <Button
                      variant="primary"
                      onClick={handleSave}
                      disabled={loading}
                    >
                      {loading ? "Saving..." : "Save"}
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => setEditMode(false)}
                      disabled={loading}
                    >
                      Cancel
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Edit Form */}
          {editMode && (
            <div className="bg-white rounded-2xl shadow-md p-8 space-y-6 mt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <InputField
                  label="Full Name"
                  name="name"
                  value={user.name ?? ""}
                  onChange={handleChange}
                  disabled
                />
                <InputField
                  label="Email"
                  name="email"
                  value={user.email ?? ""}
                  onChange={handleChange}
                  disabled
                />
                <InputField
                  label="Location"
                  name="location"
                  value={user.location ?? ""}
                  onChange={handleChange}
                />
                <InputField
                  label="NID"
                  name="nid"
                  value={user.nid ?? ""}
                  onChange={handleChange}
                />
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />

    </div>
  );
}
