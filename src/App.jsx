import { BrowserRouter, Routes, Route } from "react-router-dom";

import HomePage from "@/features/home/pages/HomePage";
import LoginPage from "@/features/auth/pages/LoginPage";
import SignupPage from "@/features/auth/pages/SignupPage";
import ProducePage from "@/features/produce/pages/ProducePage";
import EquipmentPage from "@/features/equipment/pages/EquipmentPage";
import BlogPage from "@/features/blog/pages/BlogPage";
import BlogDetailsPage from "@/features/blog/pages/BlogDetailsPage";
import ConsultationPage from "@/features/consultation/pages/ConsultationPage";
import ProfilePage from "@/features/profile/pages/ProfilePage";
import RequireAuth from "@/components/routing/RequireAuth";
import AuthGate from "@/features/auth/components/AuthGate";
import ConsultationPageSkeleton from "@/features/consultation/components/ConsultationPageSkeleton";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/profile"
          element={
            <RequireAuth>
              <ProfilePage />
            </RequireAuth>
          }
        />

        {/* Module 1: Produce marketplace */}
        <Route path="/produce" element={<ProducePage />} />

        {/* Module 2: Equipment rent / sale */}
        <Route path="/equipment" element={<EquipmentPage />} />

        {/* Module 3: Blog */}
        <Route path="/blog" element={<BlogPage />} />
        <Route path="/blog/:id" element={<BlogDetailsPage />} />

        {/* Module 4: AI consultation */}
        {/* Guests see a skeleton of the page with a login / sign up dialog */}
        <Route
          path="/ai-consultation"
          element={
            <AuthGate
              skeleton={<ConsultationPageSkeleton />}
              reason="Log in or sign up to use AI Consultation."
            >
              <ConsultationPage />
            </AuthGate>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
