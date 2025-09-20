import React, { useState, useEffect } from "react";
import axios from "axios";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import FeatureCard from "../components/AI_Consultation/FeatureCard";
import { Badge, Origami, Camera, Fish } from "lucide-react";
import Button from "../components/Button";
import ConsultationList from "../components/AI_Consultation/ConsultationList";
import NewConsultation from "../components/AI_Consultation/NewConsultation";
//import { CheckCircle, Loader2 } from "lucide-react";

export const AI_Consultation = () => {
  const [consultations, setConsultations] = useState([]);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const BASE_URL = import.meta.env.VITE_BASE_API;
  const token = localStorage.getItem("token");


  // Fetch consultation history from backend
  const fetchConsultations = async () => {
    try {

      setLoading(true);
      setError(null);

      if (!token) throw new Error("User is not authenticated");

      const res = await axios.get(`${BASE_URL}/api/consultations`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const dataArray = Array.isArray(res.data) ? res.data : [];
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
      console.log("Backend response:", res.data);
    } catch (err) {
      console.error("Failed to fetch consultations:", err);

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

  return (
    <div className="flex flex-col items-center">
      <Navbar />
      <main className="flex-1 w-full bg-gray-50">
        <div className="max-w-6xl mx-auto px-4">
          <div className="min-h-screen bg-gray-50 p-6">
            {/* Header */}
            <br />
            <div className="flex justify-between items-center mb-6 px-4 py-2">
              <div>
                <h1 className="text-2xl font-bold text-gray-800">
                  AI Agricultural Consultation
                </h1>
                <p className="text-gray-600">
                  Get instant expert advice powered by artificial intelligence
                </p>
              </div>
              <Button variant="default" onClick={() => setIsFormOpen(true)}>
                New Consultation
              </Button>
            </div>
            <br />
            {/* Top Features */}
            <div className="grid md:grid-cols-3 gap-4 mb-8">
              <FeatureCard
                logo={Camera}
                header="Early Disease Detection"
                subtext="Upload clear photos of affected leaves or plants for accurate diagnosis"
              />
              <FeatureCard
                logo={Fish}
                header="Pest Identification"
                subtext="Include close-up images of insects or damage patterns for better results"
              />
              <FeatureCard
                logo={Origami}
                header="Soil Analysis"
                subtext="Describe soil conditions, drainage, and recent weather patterns"
              />
            </div>
            <br />
            {/* Recent Consultations */}

            <ConsultationList consultations={consultations} />
          </div>
        </div>
        <NewConsultation
          isOpen={isFormOpen}
          onClose={() => setIsFormOpen(false)}

          onSuccess={fetchConsultations} // ✅ fixed: matches NewConsultation

        />
      </main>
      <Footer />
    </div>
  );
};
