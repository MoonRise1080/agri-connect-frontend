import React, { useState } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import FeatureCard from "../components/AI_Consultation/FeatureCard";
import { Badge, Origami, Camera, Fish } from "lucide-react";
import Button from "../components/Button";
import ConsultationList from "../components/AI_Consultation/ConsultationList";
import NewConsultation from "../components/AI_Consultation/NewConsultation";
//import { CheckCircle, Loader2 } from "lucide-react";


export const AI_Consultation = () => {
    const consultations = [
        {
            id: 1,
            type: "Disease",
            severity: "medium",
            title: "Tomato Blight Detection",
            description: "Brown spots appearing on tomato leaves with yellowing edges",
            recommendation:
                "This appears to be Early Blight (Alternaria solani). Recommendations: 1) Remove affected leaves immediately, 2) Apply copper-based fungicide spray, 3) Improve air circulation, 4) Water at soil level to avoid wetting leaves.",
            status: "Completed",
            date: "1/25/2025",
        },
        {
            id: 2,
            type: "Pest",
            severity: "low",
            title: "Aphid Infestation",
            description: "Small green insects clustered on plant stems and leaves",
            recommendation:
                "Aphid infestation detected. Treatment options: 1) Spray with neem oil solution, 2) Introduce ladybugs as natural predators, 3) Use insecticidal soap spray, 4) Remove heavily infested parts.",
            status: "Completed",
            date: "1/24/2025",
        },
        {
            id: 3,
            type: "Nutrition",
            severity: "medium",
            title: "Soil Nutrient Deficiency",
            description: "Yellowing between veins of leaves, poor growth observed",
            recommendation:
                "Possible magnesium deficiency. Apply magnesium sulfate (Epsom salt) to soil, ensure balanced fertilization.",
            status: "Processing",
            date: "1/23/2025",
        },
    ];

    const severityColors = {
        low: "bg-green-100 text-green-700",
        medium: "bg-yellow-100 text-yellow-700",
        high: "bg-red-100 text-red-700",
    };

    const [isFormOpen, setIsFormOpen] = useState(false);

    return (
        <div className="flex flex-col items-center">
            <Navbar />
            <main className="flex-1 w-full bg-gray-50">
                <div className="max-w-6xl mx-auto px-4">
                    <div className="min-h-screen bg-gray-50 p-6">
                        {/* Header */}<br />
                        <div className="flex justify-between items-center mb-6 px-4 py-2">
                            <div>
                                <h1 className="text-2xl font-bold text-gray-800">
                                    AI Agricultural Consultation
                                </h1>
                                <p className="text-gray-600">
                                    Get instant expert advice powered by artificial intelligence
                                </p>
                            </div>
                            <Button
                                variant="default"
                                onClick={() => setIsFormOpen(true)}
                            >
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
                />
            </main>
            <Footer />
        </div>
    );
}