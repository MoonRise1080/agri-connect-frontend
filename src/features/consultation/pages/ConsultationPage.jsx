import React, { useState, useEffect } from "react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import FeatureCard from "../components/FeatureCard";
import { Badge, Origami, Camera, Fish } from "lucide-react";
import Button from "@/components/Button";
import ConsultationList from "../components/ConsultationList";
import NewConsultationDialog from "../components/NewConsultationDialog";
import { getConsultations } from "../api";
//import { CheckCircle, Loader2 } from "lucide-react";

const ConsultationPage = () => {
  const [consultations, setConsultations] = useState([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchConsultations = async () => {
    try {
      setLoading(true);
      setError(null);
      if (!token) throw new Error("Not authenticated");

      const dataArray = await getConsultations();
      // Map backend fields to what ConsultationList expects
      const mapped = dataArray.map((c) => ({
        id: c.id,
        issue_type: c.issue_type, // keep original key
        title: c.title || "Untitled",
        problem_description: c.problem_description,
        recommendation: c.recommendation,
        created_at: c.created_at, // keep original key
      }));
      setConsultations(mapped);
    } catch (err) {
      if (err.response) {
        // Backend returned an error
        if (err.response.status === 401) {
          setError("Unauthorized: Please log in.");
        } else {
          setError(`Server Error: ${err.response.status}`);
        }
      } else {
        // Network or other error
        setError(err.message);
      }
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
            <div className="flex gap-1 bg-surface border border-gray-200 rounded-lg p-1">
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
        <NewConsultationDialog
          isOpen={isFormOpen}
          onClose={() => setIsFormOpen(false)}
          onSuccess={fetchConsultations}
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
export default ConsultationPage;
