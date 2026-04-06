import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import axios from "axios";
import Navbar from "../components/Navbar";

export default function EquipmentDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [equipment, setEquipment] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [contacted, setContacted] = useState(false);

  const base_url = import.meta.env.VITE_BASE_API;

  useEffect(() => {
    async function fetchEquipment() {
      try {
        const res = await axios.get(`${base_url}/api/equipment/${id}`);
        setEquipment(res.data.data);
        setSelectedImage(res.data.data.image_urls?.[0]);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchEquipment();
  }, [id]);

  const formatDate = (dateString) =>
    new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

  const formatPrice = (price) => new Intl.NumberFormat("en-BD").format(price);

  const getTypeBadge = (type) => {
    if (type === "for rent") return "bg-blue-600 text-white";
    if (type === "for sale") return "bg-green-600 text-white";
    return "bg-gray-500 text-white";
  };

  const getConditionBadge = (condition) => {
    const map = {
      new: "bg-emerald-500 text-white",
      "like new": "bg-blue-500 text-white",
      used: "bg-amber-500 text-white",
      "for parts": "bg-red-500 text-white",
    };
    return map[condition] || "bg-gray-400 text-white";
  };

  const getConditionText = (condition) => {
    const map = {
      new: "text-emerald-600",
      "like new": "text-blue-600",
      used: "text-amber-600",
      "for parts": "text-red-600",
    };
    return map[condition] || "text-gray-600";
  };

  const capitalize = (str) =>
    str ? str.charAt(0).toUpperCase() + str.slice(1) : "";

  if (loading) {
    return (
      <div className="bg-gray-50 min-h-screen">
        <Navbar />
        <div className="flex flex-col items-center justify-center pt-32 gap-4">
          <div className="w-10 h-10 border-4 border-gray-200 border-t-green-700 rounded-full animate-spin" />
          <p className="text-gray-500 text-sm tracking-wide">
            Loading equipment details…
          </p>
        </div>
      </div>
    );
  }

  if (!equipment) {
    return (
      <div className="bg-gray-50 min-h-screen">
        <Navbar />
        <div className="flex items-center justify-center pt-32">
          <p className="text-gray-500">Equipment not found.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen">
      <Navbar />

      {/* Breadcrumb */}
      <div className="max-w-6xl mx-auto px-6 pt-5 flex items-center gap-2 text-sm text-gray-400">
        <span
          className="text-gray-600 underline decoration-gray-300 cursor-pointer hover:text-green-700 transition-colors"
          onClick={() => navigate("/equipment")}
        >
          Equipment
        </span>
        <span>›</span>
        <span className="text-green-800 font-semibold">{equipment.title}</span>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
        {/* LEFT — Image Gallery */}
        <div className="flex gap-4">
          {/* Thumbnails */}
          {equipment.image_urls?.length > 1 && (
            <div className="flex flex-col gap-3">
              {equipment.image_urls.map((img, i) => (
                <div
                  key={i}
                  onClick={() => setSelectedImage(img)}
                  className={`w-18 h-18 rounded-xl overflow-hidden cursor-pointer border-2 transition-all ${
                    selectedImage === img
                      ? "border-green-800 shadow-md"
                      : "border-transparent hover:border-gray-300"
                  }`}
                >
                  <img
                    src={img}
                    alt={`view ${i + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
            </div>
          )}

          {/* Main Image */}
          <div className="flex-1 relative rounded-2xl overflow-hidden shadow-lg">
            <img
              src={selectedImage}
              alt={equipment.title}
              className="w-full h-[460px] object-cover"
            />
            {/* Floating Badges */}
            <div className="absolute bottom-4 left-4 flex gap-2">
              <span
                className={`text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider shadow ${getTypeBadge(equipment.type)}`}
              >
                {equipment.type === "for rent" ? "For Rent" : "For Sale"}
              </span>
              <span
                className={`text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider shadow ${getConditionBadge(equipment.condition)}`}
              >
                {capitalize(equipment.condition)}
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT — Details */}
        <div className="flex flex-col gap-5">
          {/* Category Tag */}
          <span className="inline-flex items-center gap-1.5 bg-green-50 text-green-800 text-xs font-bold px-3 py-1.5 rounded-md uppercase tracking-widest w-fit border border-green-100">
            <svg
              className="w-3.5 h-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
            </svg>
            {capitalize(equipment.category)}
          </span>

          {/* Title */}
          <h1 className="text-4xl font-bold text-gray-900 leading-tight tracking-tight">
            {equipment.title}
          </h1>

          {/* Location */}
          <div className="flex items-center gap-2 text-gray-500 text-sm -mt-2">
            <svg
              className="w-4 h-4 flex-shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" />
              <circle cx="12" cy="9" r="2.5" />
            </svg>
            {equipment.location}
          </div>

          {/* Price */}
          <div className="bg-green-50 border border-green-100 rounded-xl px-5 py-4">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">
              Price
            </p>
            <div className="flex items-baseline gap-1.5">
              <span className="text-green-700 text-lg font-semibold">Tk</span>
              <span className="text-3xl font-bold text-green-900">
                {formatPrice(equipment.price)}
              </span>
              {equipment.type === "for rent" && (
                <span className="text-gray-500 text-base font-normal">
                  / day
                </span>
              )}
            </div>
          </div>

          {/* Description */}
          <p className="text-gray-600 text-sm leading-relaxed">
            {equipment.description}
          </p>

          {/* Divider */}
          <hr className="border-gray-200" />

          {/* Specs Grid */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-0.5">
                Category
              </p>
              <p className="text-sm font-medium text-gray-800">
                {capitalize(equipment.category)}
              </p>
            </div>
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-0.5">
                Condition
              </p>
              <p
                className={`text-sm font-semibold ${getConditionText(equipment.condition)}`}
              >
                {capitalize(equipment.condition)}
              </p>
            </div>
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-0.5">
                Listing Type
              </p>
              <p className="text-sm font-semibold text-blue-600">
                {capitalize(equipment.type)}
              </p>
            </div>
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-0.5">
                Manufactured
              </p>
              <p className="text-sm font-medium text-gray-800">
                {formatDate(equipment.manufacturing_date)}
              </p>
            </div>
            <div className="col-span-2">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-0.5">
                Listed On
              </p>
              <p className="text-sm font-medium text-gray-800">
                {formatDate(equipment.created_at)}
              </p>
            </div>
          </div>

          {/* Divider */}
          <hr className="border-gray-200" />

          {/* Owner Card */}
          <div className="flex items-center gap-4 bg-white border border-gray-200 rounded-2xl px-5 py-4 shadow-sm">
            <div className="w-12 h-12 rounded-full bg-green-900 flex items-center justify-center flex-shrink-0 overflow-hidden">
              {equipment.user?.profile_picture_url ? (
                <img
                  src={equipment.user.profile_picture_url}
                  alt={equipment.user.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-white text-xl font-bold">
                  {equipment.user?.name?.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-gray-900">
                {equipment.user?.name}
              </p>
              <p className="text-xs text-gray-400">
                {equipment.user?.location || "Location not provided"}
              </p>
            </div>
            <span className="text-xs font-bold text-green-800 bg-green-50 border border-green-100 px-3 py-1 rounded-full uppercase tracking-widest">
              Owner
            </span>
          </div>

          {/* CTA Buttons */}
          <div className="flex gap-3 pt-1">
            <button
              onClick={() => setContacted(true)}
              className="flex-1 bg-green-900 hover:bg-green-800 text-white font-semibold py-3.5 rounded-xl transition-colors text-sm tracking-wide"
            >
              {contacted ? "✓ Request Sent" : "Contact Owner"}
            </button>
            <button
              onClick={() => navigate("/equipment")}
              className="flex-1 bg-white hover:bg-gray-50 text-gray-700 font-medium py-3.5 rounded-xl border border-gray-200 transition-colors text-sm"
            >
              ← Back to Listings
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
