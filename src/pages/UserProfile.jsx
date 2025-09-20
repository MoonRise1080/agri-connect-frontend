import React, { useState, useEffect, useRef } from "react";
import { getUserProfile, updateProfile } from "../api/user.js"
import InputField from "../components/InputField.jsx";
import Button from "../components/Button.jsx";
import axios from "axios";
import { Badge } from "../components/ui/badge";
import { Phone, MapPin, Star, Mail, IdCard } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";

const base_url = import.meta.env.VITE_BASE_API || "";

export default function UserProfile() {
  const [user, setUser] = useState({
    name: "",
    email: "",
    phone: "",
    nid: "",
    location:"",
  });
  const [editMode, setEditMode] = useState(false);
  const [profilePictureFile, setProfilePictureFile] = useState(null);
  const [products, setProducts] = useState([]);
  const [equipments, setEquipments] = useState([]);
  const fileInputRef = useRef();
  const navigate = useNavigate();

  // Load user profile
  useEffect(() => {
    getUserProfile()
      .then(data => {
        setUser(prev => ({
          ...prev,
          ...data,
        })); 
      })
      .catch (err => console.error("Failed to load profile.", err));

  }, []);

  // Load products
  // useEffect(() => {
  //   async function loadProducts() {
  //     if (base_url) {
  //       try {
  //         const res = await axios.get(`${base_url}/api/products`);
  //         setProducts(res.data);
  //       } catch (err) {
  //         console.error("Failed to load products:", err);
  //       }
  //     } else {
  //       // setProducts([
  //       //   { id: 1, name: "Tomatoes", price: "৳50/kg", imageUrl: "/images/tomato.jpg" },
  //       //   { id: 2, name: "Rice", price: "৳60/kg", imageUrl: "/images/rice.jpg" },
  //       // ]);
  //     }
  //   }
  //   loadProducts();
  // }, []);

  // // Load equipments
  // useEffect(() => {
  //   async function loadEquipments() {
  //     if (base_url) {
  //       try {
  //         const res = await axios.get(`${base_url}/api/equipments`);
  //         setEquipments(res.data);
  //       } catch (err) {
  //         console.error("Failed to load equipments:", err);
  //       }
  //     } else {
  //       // setEquipments([
  //       //   { id: 1, name: "Tractor", price: "৳1500/day", imageUrl: "/images/tractor.jpg" },
  //       //   { id: 2, name: "Plough", price: "৳500/day", imageUrl: "/images/plough.jpg" },
  //       // ]);
  //     }
  //   }
  //   loadEquipments();
  // }, []);

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    setUser((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    try {
      console.log("hello3");
      const formData = new FormData();
      Object.keys(user).forEach(key => formData.append(key, user[key]));
      const updatedUser = await updateProfile(formData);
      setUser(prev => ({
        ...prev,
        ...updatedUser,
      }));
      console.log("Profile updated successfully.");
      setEditMode(false);
    } catch (error) {
      console.error("Failed to update profile", error);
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
          
          {/* Profile Icon */}
          <div className="flex flex-col items-center space-y-2 mb-4">
            <div className="w-24 h-24 rounded-full overflow-hidden bg-200 border-4 border-green-500">
                <img src="/image/user-avater.png" className="w-full h-full object-cover" />
            </div>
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
                <span>{user.location}</span>
              </div>
              <div className="flex items-center justify-center gap-2 text-green-700">
                <Mail className="h-4 w-4" />
                <span>{user.email}</span>
              </div>
              <div className="flex items-center justify-center gap-2 text-green-700">
                <IdCard className="h-4 w-4" />
                <span>{user.nid}</span>
              </div>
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
              <InputField label="Full Name" name="name" value={user.name ?? ""} onChange={handleChange} disabled={!editMode} />
              <InputField label="Email" name="email" value={user.email ?? ""} onChange={handleChange} disabled={!editMode} />
              <InputField label="Phone" name="phone" value={user.phone ?? ""} onChange={handleChange} disabled={!editMode} />
              <InputField label="Location" name="location" value={user.location ?? ""} onChange={handleChange} disabled={!editMode} />
              <InputField label="nid" name="nid" value={user.nid ?? ""} onChange={handleChange} disabled={!editMode} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* <InputField label="Farm Name" name="farmName" value={user.farmName} onChange={handleChange} disabled={!editMode} />
              <InputField label="Farm Location" name="farmLocation" value={user.farmLocation} onChange={handleChange} disabled={!editMode} />
              <InputField label="Preferred Crops" name="preferredCrops" value={user.preferredCrops} onChange={handleChange} disabled={!editMode} /> */}
            </div>
          </div>
        )}
      </div>
        
      </main>
      <Footer/>
    </div>
  );
}
