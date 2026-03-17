import { useState, useEffect } from "react";
import axios from "axios";
import {
  X,
  Upload,
  Leaf,
  Bug,
  Droplets,
  CloudRain,
  Zap,
  TrendingUp,
  HelpCircle,
  Trash2,
} from "lucide-react";

const cropOptions = [
  "Wheat",
  "Corn",
  "Rice",
  "Soybeans",
  "Cotton",
  "Potatoes",
  "Tomatoes",
  "Apples",
  "Grapes",
  "Other",
];

const issueOptions = [
  { label: "Pest Infestation", value: "Pest infestation", icon: Bug },
  { label: "Disease", value: "Disease", icon: Leaf },
  { label: "Nutrient Deficiency", value: "Nutrient deficiency", icon: Zap },
  { label: "Water Issues", value: "Water issues", icon: Droplets },
  { label: "Weather Damage", value: "Weather damage", icon: CloudRain },
  {
    label: "Growth Abnormalities",
    value: "Growth abnormalities",
    icon: TrendingUp,
  },
  { label: "Other", value: "Other", icon: HelpCircle },
];

export default function NewConsultation({ isOpen, onClose, onSuccess }) {
  const base_url = import.meta.env.VITE_BASE_API;

  const [formData, setFormData] = useState({
    cropType: "",
    issueType: "",
    problemDescription: "",
  });
  const [image, setImage] = useState(null); // { file, preview }
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "auto";
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleInput = (field, value) =>
    setFormData((prev) => ({ ...prev, [field]: value }));

  const setImageFile = (file) => {
    if (!file) return;
    const validTypes = [
      "image/jpeg",
      "image/png",
      "image/jpg",
      "image/gif",
      "image/webp",
    ];
    if (!validTypes.includes(file.type))
      return alert("Please upload a valid image file.");
    if (file.size > 10 * 1024 * 1024) return alert("Image must be under 10MB.");
    if (image) URL.revokeObjectURL(image.preview);
    setImage({ file, preview: URL.createObjectURL(file) });
  };

  const removeImage = () => {
    if (image) URL.revokeObjectURL(image.preview);
    setImage(null);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) setImageFile(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload = new FormData();
      payload.append("cropType", formData.cropType);
      payload.append("issueType", formData.issueType);
      payload.append("problemDescription", formData.problemDescription);
      if (image) payload.append("image", image.file);

      await axios.post(`${base_url}/api/consultations/generate`, payload, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });

      if (onSuccess) onSuccess();
      handleClose();
    } catch (err) {
      console.error("Failed to submit consultation:", err);
      alert(
        err.response?.data?.message ||
          "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({ cropType: "", issueType: "", problemDescription: "" });
    if (image) URL.revokeObjectURL(image.preview);
    setImage(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{
        backgroundColor: "rgba(0,0,0,0.55)",
        backdropFilter: "blur(6px)",
      }}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden"
        style={{ maxHeight: "92vh", animation: "fadeInScale 0.2s ease-out" }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-4"
          style={{
            background: "linear-gradient(135deg, #166534 0%, #15803d 100%)",
          }}
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
              <Leaf size={18} className="text-white" />
            </div>
            <h2 className="text-white text-lg font-semibold tracking-tight">
              New Consultation
            </h2>
          </div>
          <button
            onClick={handleClose}
            className="text-white/70 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="overflow-y-auto p-6 space-y-5"
          style={{ maxHeight: "calc(92vh - 72px)" }}
        >
          {/* Crop Type */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              Crop Type <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.cropType}
              onChange={(e) => handleInput("cropType", e.target.value)}
              required
              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm
                         focus:outline-none focus:ring-2 focus:ring-green-500
                         bg-gray-50 text-gray-800"
            >
              <option value="">Select crop...</option>
              {cropOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Issue Type pills */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Issue Type <span className="text-red-500">*</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {issueOptions.map(({ label, value, icon: Icon }) => {
                const active = formData.issueType === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => handleInput("issueType", value)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full
                                text-xs font-medium border transition-all
                                ${
                                  active
                                    ? "bg-green-600 text-white border-green-600"
                                    : "bg-white text-gray-600 border-gray-200 hover:border-green-400"
                                }`}
                  >
                    <Icon size={12} /> {label}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              value={formData.issueType}
              required
              onChange={() => {}}
              className="sr-only"
            />
          </div>

          {/* Problem Description */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              Describe the Problem <span className="text-red-500">*</span>
            </label>
            <textarea
              value={formData.problemDescription}
              onChange={(e) =>
                handleInput("problemDescription", e.target.value)
              }
              placeholder="Describe what you're observing — symptoms, when it started, affected area size..."
              required
              rows={4}
              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm
                         focus:outline-none focus:ring-2 focus:ring-green-500
                         bg-gray-50 text-gray-800 resize-none placeholder-gray-400"
            />
          </div>

          {/* Single Image Upload */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              Photo{" "}
              <span className="text-gray-400 font-normal">
                (optional, 1 image)
              </span>
            </label>

            {!image ? (
              <div
                onDrop={handleDrop}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                className={`border-2 border-dashed rounded-xl p-5 text-center transition-colors
                            ${
                              dragOver
                                ? "border-green-400 bg-green-50"
                                : "border-gray-200 hover:border-green-300 bg-gray-50"
                            }`}
              >
                <Upload size={22} className="mx-auto mb-2 text-gray-400" />
                <p className="text-sm text-gray-500">
                  Drag & drop a photo here, or{" "}
                  <label className="text-green-600 font-medium cursor-pointer hover:underline">
                    browse
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => setImageFile(e.target.files[0])}
                    />
                  </label>
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  JPEG, PNG, WebP — max 10MB
                </p>
              </div>
            ) : (
              <div className="relative inline-block">
                <img
                  src={image.preview}
                  alt="Preview"
                  className="h-40 w-auto rounded-xl border border-gray-200 object-cover"
                />
                <button
                  type="button"
                  onClick={removeImage}
                  className="absolute top-2 right-2 bg-black/60 text-white rounded-full p-1
                             hover:bg-black/80 transition-colors"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={handleClose}
              disabled={loading}
              className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm
                         font-medium text-gray-700 hover:bg-gray-50 transition-colors
                         disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-white
                         transition-all disabled:opacity-60 disabled:cursor-not-allowed
                         flex items-center justify-center gap-2"
              style={{
                background: loading
                  ? "#86efac"
                  : "linear-gradient(135deg, #166534, #15803d)",
              }}
            >
              {loading ? (
                <>
                  <svg
                    className="animate-spin h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                    />
                  </svg>
                  Analyzing...
                </>
              ) : (
                "Submit for Analysis"
              )}
            </button>
          </div>
        </form>
      </div>

      <style>{`
        @keyframes fadeInScale {
          from { opacity: 0; transform: scale(0.96) translateY(8px); }
          to   { opacity: 1; transform: scale(1) translateY(0); }
        }
      `}</style>
    </div>
  );
}
