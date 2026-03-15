// import React, { useState, useEffect } from "react";
// import axios from "axios";
// import Navbar from "../components/Navbar";
// import Footer from "../components/Footer";
// import FeatureCard from "../components/AI_Consultation/FeatureCard";
// import { Badge, Origami, Camera, Fish } from "lucide-react";
// import Button from "../components/Button";
// import ConsultationList from "../components/AI_Consultation/ConsultationList";
// import NewConsultation from "../components/AI_Consultation/NewConsultation";
// //import { CheckCircle, Loader2 } from "lucide-react";

// export const AI_Consultation = () => {
//   const [consultations, setConsultations] = useState([]);
//   const [isFormOpen, setIsFormOpen] = useState(false);

//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState(null);

//   const BASE_URL = import.meta.env.VITE_BASE_API;
//   const token = localStorage.getItem("token");

//   // Fetch consultation history from backend
//   const fetchConsultations = async () => {
//     try {

//       setLoading(true);
//       setError(null);

//       if (!token) throw new Error("User is not authenticated");

//       const res = await axios.get(`${BASE_URL}/api/consultations`, {
//         headers: { Authorization: `Bearer ${token}` },
//       });
//       const dataArray = Array.isArray(res.data) ? res.data : [];
//       // Map backend fields to what ConsultationList expects
//       const mapped = dataArray.map((c) => ({
//         id: c.id,
//         issue_type: c.issue_type, // keep original key
//         title: c.title || "Untitled",
//         problem_description: c.problem_description,
//         recommendation: c.recommendation,
//         created_at: c.created_at, // keep original key
//       }));
//       setConsultations(mapped);
//       console.log("Backend response:", res.data);
//     } catch (err) {
//       console.error("Failed to fetch consultations:", err);

//       if (err.response) {
//         // Backend returned an error
//         if (err.response.status === 401) {
//           setError("Unauthorized: Please log in.");
//         } else {
//           setError(`Server Error: ${err.response.status}`);
//         }
//       } else {
//         // Network or other error
//         setError(err.message);
//       }
//     } finally {
//       setLoading(false);

//     }
//   };

//   useEffect(() => {
//     fetchConsultations();
//   }, []);

//   return (
//     <div className="flex flex-col items-center">
//       <Navbar />
//       <main className="flex-1 w-full bg-gray-50">
//         <div className="max-w-6xl mx-auto px-4">
//           <div className="min-h-screen bg-gray-50 p-6">
//             {/* Header */}
//             <br />
//             <div className="flex justify-between items-center mb-6 px-4 py-2">
//               <div>
//                 <h1 className="text-2xl font-bold text-gray-800">
//                   AI Agricultural Consultation
//                 </h1>
//                 <p className="text-gray-600">
//                   Get instant expert advice powered by artificial intelligence
//                 </p>
//               </div>
//               <Button variant="default" onClick={() => setIsFormOpen(true)}>
//                 New Consultation
//               </Button>
//             </div>
//             <br />
//             {/* Top Features */}
//             <div className="grid md:grid-cols-3 gap-4 mb-8">
//               <FeatureCard
//                 logo={Camera}
//                 header="Early Disease Detection"
//                 subtext="Upload clear photos of affected leaves or plants for accurate diagnosis"
//               />
//               <FeatureCard
//                 logo={Fish}
//                 header="Pest Identification"
//                 subtext="Include close-up images of insects or damage patterns for better results"
//               />
//               <FeatureCard
//                 logo={Origami}
//                 header="Soil Analysis"
//                 subtext="Describe soil conditions, drainage, and recent weather patterns"
//               />
//             </div>
//             <br />
//             {/* Recent Consultations */}

//             <ConsultationList consultations={consultations} />
//           </div>
//         </div>
//         <NewConsultation
//           isOpen={isFormOpen}
//           onClose={() => setIsFormOpen(false)}

//           onSuccess={fetchConsultations} // ✅ fixed: matches NewConsultation

//         />
//       </main>
//       <Footer />
//     </div>
//   );
// };
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import NewConsultation from "../components/AI_Consultation/NewConsultation";
import FeatureCard from "../components/AI_Consultation/FeatureCard";
import {
  Camera,
  Bug,
  Sprout,
  Plus,
  Leaf,
  ChevronRight,
  AlertCircle,
  Loader2,
  MessageSquare,
  Image as ImageIcon,
} from "lucide-react";

// Badge colours keyed by issue type
const issueMeta = {
  "pest infestation": {
    color: "bg-purple-100 text-purple-700 border-purple-200",
    dot: "bg-purple-500",
  },
  disease: {
    color: "bg-red-100 text-red-700 border-red-200",
    dot: "bg-red-500",
  },
  "nutrient deficiency": {
    color: "bg-yellow-100 text-yellow-700 border-yellow-200",
    dot: "bg-yellow-500",
  },
  "water issues": {
    color: "bg-blue-100 text-blue-700 border-blue-200",
    dot: "bg-blue-500",
  },
  "weather damage": {
    color: "bg-orange-100 text-orange-700 border-orange-200",
    dot: "bg-orange-500",
  },
  "growth abnormalities": {
    color: "bg-teal-100 text-teal-700 border-teal-200",
    dot: "bg-teal-500",
  },
  other: {
    color: "bg-gray-100 text-gray-600 border-gray-200",
    dot: "bg-gray-400",
  },
};

const getIssueMeta = (type = "") =>
  issueMeta[type.toLowerCase()] ?? issueMeta["other"];

const formatDate = (iso) =>
  new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

// ── Consultation Card ───────────────────────────────────────────────────────
function ConsultationCard({ consultation, onClick }) {
  const meta = getIssueMeta(consultation.issue_type);
  const msgCount = (consultation.conversation_history ?? []).length;
  const imgCount = (consultation.image_urls ?? []).length;
  const previewText =
    consultation.recommendation?.slice(0, 110) +
    (consultation.recommendation?.length > 110 ? "…" : "");

  return (
    <button
      onClick={onClick}
      className="group w-full text-left bg-white rounded-2xl border border-gray-100
                 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200
                 overflow-hidden flex flex-col"
    >
      {/* Top accent bar */}
      <div
        className="h-1 w-full"
        style={{ background: "linear-gradient(90deg, #166534, #4ade80)" }}
      />

      <div className="p-5 flex flex-col gap-3 flex-1">
        {/* Badge + date */}
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full
                            text-xs font-medium border ${meta.color}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
            {consultation.issue_type}
          </span>
          <span className="text-xs text-gray-400">
            {formatDate(consultation.created_at)}
          </span>
        </div>

        {/* Title */}
        <h3
          className="font-semibold text-gray-900 text-base leading-snug
                       group-hover:text-green-700 transition-colors line-clamp-2"
        >
          {consultation.title || "Untitled Consultation"}
        </h3>

        {/* Crop + preview */}
        <div className="flex items-center gap-1.5 text-xs text-gray-500">
          <Leaf size={12} className="text-green-600 flex-shrink-0" />
          <span className="font-medium text-green-700">
            {consultation.crop_type}
          </span>
        </div>

        <p className="text-sm text-gray-500 leading-relaxed line-clamp-3 flex-1">
          {previewText || consultation.problem_description?.slice(0, 110)}
        </p>

        {/* Footer meta */}
        <div className="flex items-center justify-between pt-2 border-t border-gray-50">
          <div className="flex items-center gap-3 text-xs text-gray-400">
            {msgCount > 0 && (
              <span className="flex items-center gap-1">
                <MessageSquare size={11} /> {Math.floor(msgCount / 2)} replies
              </span>
            )}
            {imgCount > 0 && (
              <span className="flex items-center gap-1">
                <ImageIcon size={11} /> {imgCount} photo
                {imgCount > 1 ? "s" : ""}
              </span>
            )}
          </div>
          <span
            className={`text-xs font-medium px-2 py-0.5 rounded-full
                            ${
                              consultation.status === "completed"
                                ? "bg-gray-100 text-gray-500"
                                : "bg-green-50 text-green-700"
                            }`}
          >
            {consultation.status === "completed" ? "Closed" : "Active"}
          </span>
        </div>
      </div>

      {/* View arrow */}
      <div
        className="px-5 py-3 bg-gray-50 border-t border-gray-100
                      flex items-center justify-end gap-1 text-xs text-gray-400
                      group-hover:text-green-600 group-hover:bg-green-50 transition-colors"
      >
        View conversation <ChevronRight size={13} />
      </div>
    </button>
  );
}

// ── Main Page ───────────────────────────────────────────────────────────────
export const AI_Consultation = () => {
  const BASE_URL = import.meta.env.VITE_BASE_API;
  const token = localStorage.getItem("token");
  const navigate = useNavigate();

  const [consultations, setConsultations] = useState([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("all");

  const fetchConsultations = async () => {
    try {
      setLoading(true);
      setError(null);
      if (!token) throw new Error("Not authenticated");

      const res = await axios.get(`${BASE_URL}/api/consultations?per_page=50`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      // Laravel pagination wraps data in a `data` key
      const raw = res.data?.data ?? res.data;
      setConsultations(Array.isArray(raw) ? raw : []);
    } catch (err) {
      setError(
        err.response?.status === 401
          ? "Please log in to view your consultations."
          : "Failed to load consultations. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConsultations();
  }, []);

  const filtered =
    filter === "all"
      ? consultations
      : consultations.filter((c) => c.status === filter);

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-8">
        {/* ── Page header ── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
              AI Agricultural Consultation
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              Get expert advice powered by AI — describe your issue or upload
              photos
            </p>
          </div>
          <button
            onClick={() => setIsFormOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold
                       text-white shadow-sm hover:shadow-md transition-all duration-150 flex-shrink-0"
            style={{ background: "linear-gradient(135deg, #166534, #15803d)" }}
          >
            <Plus size={16} /> New Consultation
          </button>
        </div>

        {/* ── Feature cards ── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
          <FeatureCard
            logo={Camera}
            header="Photo Diagnosis"
            subtext="Upload photos of affected plants for accurate visual analysis"
          />
          <FeatureCard
            logo={Bug}
            header="Pest Identification"
            subtext="Identify insects and damage patterns with AI assistance"
          />
          <FeatureCard
            logo={Sprout}
            header="Growth & Soil"
            subtext="Get advice on nutrients, water, and abnormal growth"
          />
        </div>

        {/* ── Consultation list ── */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">
              Your Consultations
              {!loading && (
                <span className="ml-2 text-sm font-normal text-gray-400">
                  ({filtered.length})
                </span>
              )}
            </h2>

            {/* Status filter */}
            <div className="flex gap-1 bg-white border border-gray-200 rounded-lg p-1">
              {["all", "active", "completed"].map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-3 py-1 rounded-md text-xs font-medium capitalize transition-colors
                                    ${
                                      filter === f
                                        ? "bg-green-600 text-white"
                                        : "text-gray-500 hover:text-gray-800"
                                    }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {/* Loading */}
          {loading && (
            <div className="flex items-center justify-center py-20 text-gray-400">
              <Loader2 size={28} className="animate-spin mr-3" />
              <span>Loading consultations...</span>
            </div>
          )}

          {/* Error */}
          {error && !loading && (
            <div
              className="flex items-center gap-3 bg-red-50 border border-red-200
                            rounded-xl px-5 py-4 text-red-700 text-sm"
            >
              <AlertCircle size={18} className="flex-shrink-0" />
              {error}
            </div>
          )}

          {/* Empty state */}
          {!loading && !error && filtered.length === 0 && (
            <div className="text-center py-20 text-gray-400">
              <Leaf size={40} className="mx-auto mb-3 opacity-30" />
              <p className="font-medium text-gray-500">No consultations yet</p>
              <p className="text-sm mt-1">
                Start your first consultation to get AI-powered advice
              </p>
              <button
                onClick={() => setIsFormOpen(true)}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl
                                 text-sm font-medium text-green-700 border border-green-200
                                 hover:bg-green-50 transition-colors"
              >
                <Plus size={15} /> New Consultation
              </button>
            </div>
          )}

          {/* Cards grid */}
          {!loading && !error && filtered.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((c) => (
                <ConsultationCard
                  key={c.id}
                  consultation={c}
                  onClick={() => navigate(`/ai-consultation/${c.id}`)}
                />
              ))}
            </div>
          )}
        </div>
        <NewConsultation
          isOpen={isFormOpen}
          onClose={() => setIsFormOpen(false)}

          onSuccess={fetchConsultations} // ✅ fixed: matches NewConsultation

        />
      </main>

      <Footer />

      <NewConsultation
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSuccess={() => {
          setIsFormOpen(false);
          fetchConsultations();
        }}
      />
    </div>
  );
};
