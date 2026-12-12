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
        <Route
          path="/ai-consultation"
          element={
            <RequireAuth>
              <ConsultationPage />
            </RequireAuth>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
