import { BrowserRouter, Routes, Route } from "react-router-dom";

import HomePage from "@/features/home/pages/HomePage";
import LoginPage from "@/features/auth/pages/LoginPage";
import SignupPage from "@/features/auth/pages/SignupPage";
import ResetPasswordPage from "@/features/auth/pages/ResetPasswordPage";
import ProducePage from "@/features/produce/pages/ProducePage";
import ProduceDetailsPage from "@/features/produce/pages/ProduceDetailsPage";
import EquipmentPage from "@/features/equipment/pages/EquipmentPage";
import EquipmentDetailsPage from "@/features/equipment/pages/EquipmentDetailsPage";
import BlogPage from "@/features/blog/pages/BlogPage";
import BlogDetailsPage from "@/features/blog/pages/BlogDetailsPage";
import ConsultationPage from "@/features/consultation/pages/ConsultationPage";
import ProfilePage from "@/features/profile/pages/ProfilePage";
import CompleteProfilePage from "@/features/profile/pages/CompleteProfilePage";
import RequireAuth from "@/components/routing/RequireAuth";
import RequireAdmin from "@/components/routing/RequireAdmin";
import AuthGate from "@/features/auth/components/AuthGate";
import AuthPromptProvider from "@/features/auth/components/AuthPromptProvider";
import MessagingKeysProvider from "@/features/messaging/components/MessagingKeysProvider";
import MessagesPage from "@/features/messaging/pages/MessagesPage";
import ConsultationPageSkeleton from "@/features/consultation/components/ConsultationPageSkeleton";
import AdminLayout from "@/features/admin/layout/AdminLayout";
import AdminOverviewPage from "@/features/admin/pages/AdminOverviewPage";
import AdminReportsPage from "@/features/admin/pages/AdminReportsPage";
import AdminReportDetailPage from "@/features/admin/pages/AdminReportDetailPage";
import AdminUsersPage from "@/features/admin/pages/AdminUsersPage";
import AdminUserDetailPage from "@/features/admin/pages/AdminUserDetailPage";
import AdminProducePage from "@/features/admin/pages/AdminProducePage";
import AdminEquipmentPage from "@/features/admin/pages/AdminEquipmentPage";
import AdminBlogPage from "@/features/admin/pages/AdminBlogPage";
import AdminContactRevealsPage from "@/features/admin/pages/AdminContactRevealsPage";
import AdminActivityPage from "@/features/admin/pages/AdminActivityPage";

function App() {
  return (
    <BrowserRouter>
      {/* Chat keys and the PIN dialogs, for any page that needs them (FE-3.2) */}
      <MessagingKeysProvider>
      {/* Guest login dialog that any page can open (List produce / List equipment) */}
      <AuthPromptProvider>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/login" element={<LoginPage />} />
        {/* The link in the password reset email (FE-1.4) */}
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route
          path="/profile"
          element={
            <RequireAuth>
              <ProfilePage />
            </RequireAuth>
          }
        />
        <Route
          path="/profile/complete"
          element={
            <RequireAuth>
              <CompleteProfilePage />
            </RequireAuth>
          }
        />

        {/* Module 1: Produce marketplace */}
        <Route path="/produce" element={<ProducePage />} />
        <Route path="/produce/:id" element={<ProduceDetailsPage />} />

        {/* Module 2: Equipment rent / sale */}
        <Route path="/equipment" element={<EquipmentPage />} />
        <Route path="/equipment/:id" element={<EquipmentDetailsPage />} />

        {/* Messages (FE-3.4): the contact list, and the chat at /messages/:id */}
        <Route
          path="/messages"
          element={
            <RequireAuth>
              <MessagesPage />
            </RequireAuth>
          }
        />
        <Route
          path="/messages/:id"
          element={
            <RequireAuth>
              <MessagesPage />
            </RequireAuth>
          }
        />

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

        {/* Admin panel (Phase 9, FE-9.1): own shell, no market Navbar / Footer / pattern.
            Other /admin children are added as their pages land (FE-9.2 onwards). */}
        <Route
          path="/admin/*"
          element={
            <RequireAdmin>
              <AdminLayout />
            </RequireAdmin>
          }
        >
          <Route index element={<AdminOverviewPage />} />
          <Route path="reports" element={<AdminReportsPage />} />
          <Route path="reports/:id" element={<AdminReportDetailPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="users/:id" element={<AdminUserDetailPage />} />
          <Route path="produce" element={<AdminProducePage />} />
          <Route path="equipment" element={<AdminEquipmentPage />} />
          <Route path="blog" element={<AdminBlogPage />} />
          <Route path="contact-reveals" element={<AdminContactRevealsPage />} />
          <Route path="activity" element={<AdminActivityPage />} />
        </Route>
      </Routes>
      </AuthPromptProvider>
      </MessagingKeysProvider>
    </BrowserRouter>
  );
}

export default App;
