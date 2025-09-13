import React, { useState, useEffect, useRef } from "react";
import InputField from "../components/InputField.jsx";
import Button from "../components/Button.jsx";
import axios from "axios";
import { Badge } from "../components/ui/badge";
import { Phone, MapPin, Star } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";

const base_url = import.meta.env.VITE_BASE_API || "";

export default function UserProfile() {
  const [user, setUser] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    farmName: "",
    farmLocation: "",
    preferredCrops: "",
    profilePictureUrl: "",
  });
  const [editMode, setEditMode] = useState(false);
  const [profilePictureFile, setProfilePictureFile] = useState(null);
  const [products, setProducts] = useState([]);
  const [equipments, setEquipments] = useState([]);
  const fileInputRef = useRef();
  const navigate = useNavigate();

  // Load user profile
  useEffect(() => {
    async function loadUser() {
      if (base_url) {
        try {
          const res = await axios.get(`${base_url}/api/profile`, {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          });
          setUser(res.data);
        } catch (err) {
          console.error("Failed to load user profile:", err);
        }
      } else {
        setUser({
          name: "John Doe",
          email: "john@example.com",
          phone: "+880 1234 567890",
          address: "Dhaka, Bangladesh",
          farmName: "Green Fields Farm",
          farmLocation: "Gazipur",
          preferredCrops: "Rice, Tomato",
          profilePictureUrl: "",
        });
      }
    }
    loadUser();
  }, []);

  // Load products
  useEffect(() => {
    async function loadProducts() {
      if (base_url) {
        try {
          const res = await axios.get(`${base_url}/api/products`);
          setProducts(res.data);
        } catch (err) {
          console.error("Failed to load products:", err);
        }
      } else {
        setProducts([
          { id: 1, name: "Tomatoes", price: "৳50/kg", imageUrl: "/images/tomato.jpg" },
          { id: 2, name: "Rice", price: "৳60/kg", imageUrl: "/images/rice.jpg" },
        ]);
      }
    }
    loadProducts();
  }, []);

  // Load equipments
  useEffect(() => {
    async function loadEquipments() {
      if (base_url) {
        try {
          const res = await axios.get(`${base_url}/api/equipments`);
          setEquipments(res.data);
        } catch (err) {
          console.error("Failed to load equipments:", err);
        }
      } else {
        setEquipments([
          { id: 1, name: "Tractor", price: "৳1500/day", imageUrl: "/images/tractor.jpg" },
          { id: 2, name: "Plough", price: "৳500/day", imageUrl: "/images/plough.jpg" },
        ]);
      }
    }
    loadEquipments();
  }, []);

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    if (files && name === "profilePicture") {
      setProfilePictureFile(files[0]);
    } else {
      setUser((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSave = async () => {
    const form = new FormData();
    form.append("name", user.name);
    form.append("email", user.email);
    form.append("phone", user.phone);
    form.append("address", user.address);
    form.append("farmName", user.farmName);
    form.append("farmLocation", user.farmLocation);
    form.append("preferredCrops", user.preferredCrops);
    if (profilePictureFile) form.append("profilePicture", profilePictureFile);

    try {
      if (base_url) {
        // const res = await axios.put(`${base_url}/api/profile/update`, form, {
        //   headers: {
        //     "Content-Type": "multipart/form-data",
        //     Authorization: `Bearer ${localStorage.getItem("token")}`,
        //   },
        //   timeout: 20000,
        // });
        // setUser(res.data);
      }
      setEditMode(false);
    } catch (err) {
      console.error("Failed to save profile:", err);
    }
  };

  return (
    <div className="min-h-screen bg-green-50">
    <Navbar />

    <main className="max-w-6xl mx-auto py-12 px-6 space-y-12 bg-gradient-to-br from-blue-50 to-green-50">
      {/* Badge on User Profile */}
      <div className="flex justify-center mb-6">
        <div className="inline-flex items-center bg-green-100 text-green-800 px-4 py-2 rounded-full text-sm font-medium mb-6">
          <span className="mr-2">👤</span>
          Farmer Profile
        </div>
      </div>

      {/* Profile Header */}
      <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-6 rounded-lg border border-green-200">
        <div className="flex flex-col items-center gap-6">
          
          {/* Profile Image */}
          <div className="flex flex-col items-center space-y-2 mb-4">
            <div className="w-24 h-24 rounded-full overflow-hidden bg-gray-200">
              {profilePictureFile ? (
                <img
                  src={URL.createObjectURL(profilePictureFile)}
                  alt="Profile"
                  className="w-full h-full object-cover"
                />
              ) : user.profilePictureUrl ? (
                <img
                  src={user.profilePictureUrl}
                  alt="Profile"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400">?</div>
              )}
            </div>
            {editMode && (
              <input
                type="file"
                name="profilePicture"
                accept="image/*"
                onChange={handleChange}
                ref={fileInputRef}
                className="block text-xs text-gray-600"
              />
            )}
          </div>

          {/* User Info */}
          <div className="flex-1 text-center">
            <h1 className="text-2xl font-semibold text-green-800 mb-2">{user.name}</h1>
            {/* Phone & Location */}
            <div className="flex flex-col sm:flex-row gap-4 mb-3 justify-center">
              <div className="flex items-center justify-center gap-2 text-green-700">
                <Phone className="h-4 w-4" />
                <span>{user.phone}</span>
              </div>
              <div className="flex items-center justify-center gap-2 text-green-700">
                <MapPin className="h-4 w-4" />
                <span>{user.farmLocation}</span>
              </div>
            </div>

            {/* Rating & Listings */}
            <div className="flex flex-col sm:flex-row items-center gap-4 justify-center">
              <div className="flex items-center gap-1">
                <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                <span className="text-green-800 font-medium">4.8</span>
                <span className="text-green-600">(127 reviews)</span>
              </div>
              <Badge variant="secondary" className="bg-green-100 text-green-800">
                {products.length + equipments.length} Active Listings
              </Badge>
            </div>

            {/* Edit / Save Buttons */}
            <div className="mt-4 flex gap-4 justify-center">
              {!editMode ? (
                <Button variant="primary" onClick={() => setEditMode(true)}>Edit Profile</Button>
              ) : (
                <>
                  <Button variant="primary" onClick={handleSave}>Save</Button>
                  <Button variant="secondary" onClick={() => setEditMode(false)}>Cancel</Button>
                </>
              )}
            </div>
          </div>
        </div>
        
        {/* Profile Edit Form */}
        {editMode && (
          <div className="bg-white rounded-2xl shadow-md p-8 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <InputField label="Full Name" name="name" value={user.name} onChange={handleChange} disabled={!editMode} />
              <InputField label="Email" name="email" value={user.email} onChange={handleChange} disabled={!editMode} />
              <InputField label="Phone" name="phone" value={user.phone} onChange={handleChange} disabled={!editMode} />
              <InputField label="Address" name="address" value={user.address} onChange={handleChange} disabled={!editMode} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <InputField label="Farm Name" name="farmName" value={user.farmName} onChange={handleChange} disabled={!editMode} />
              <InputField label="Farm Location" name="farmLocation" value={user.farmLocation} onChange={handleChange} disabled={!editMode} />
              <InputField label="Preferred Crops" name="preferredCrops" value={user.preferredCrops} onChange={handleChange} disabled={!editMode} />
            </div>
          </div>
        )}
      </div>

        {/* Stats / Feature Cards */}
        <div className="py-12 bg-green-50">
          <div className="max-w-6xl mx-auto px-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">

              {/* Products */}
              <div className="text-center p-6 rounded-xl bg-green-50 border border-green-100">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h18v4H3V3zm0 7h18v11H3V10z" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Products</h3>
                <p className="text-sm text-gray-600">{products.length} Listed</p>
              </div>

              {/* Equipments */}
              <div className="text-center p-6 rounded-xl bg-green-50 border border-green-100">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-6h6v6H9zm-3 0h12v-6H6v6z" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Equipments</h3>
                <p className="text-sm text-gray-600">{equipments.length} Listed</p>
              </div>

              {/* Active Listings */}
              <div className="text-center p-6 rounded-xl bg-green-50 border border-green-100">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7h18M3 12h18M3 17h18" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Active Listings</h3>
                <p className="text-sm text-gray-600">{products.length + equipments.length}</p>
              </div>

              {/* Average Rating */}
              <div className="text-center p-6 rounded-xl bg-green-50 border border-green-100">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.948a1 1 0 00.95.69h4.154c.969 0 1.371 1.24.588 1.81l-3.366 2.448a1 1 0 00-.364 1.118l1.287 3.948c.3.921-.755 1.688-1.538 1.118l-3.366-2.448a1 1 0 00-1.175 0l-3.366 2.448c-.783.57-1.838-.197-1.538-1.118l1.287-3.948a1 1 0 00-.364-1.118L2.075 9.375c-.783-.57-.38-1.81.588-1.81h4.154a1 1 0 00.95-.69l1.286-3.948z" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Average Rating</h3>
                <p className="text-sm text-gray-600">4.8 / 5</p>
              </div>

            </div>
          </div>
        </div>
      </main>
      <Footer/>
    </div>
  );
}
