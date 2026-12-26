import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/authContext";
import LoadingScreen from "@/components/LoadingScreen";

/**
 * Admin routes guard (FE-9.1, decision UI16). Guests go to /login and come back here after
 * logging in; logged-in non-admins are sent to the home page. `user.is_admin` only shows or
 * hides the panel: the backend's `admin` middleware stays the authority (403 FORBIDDEN).
 */
export default function RequireAdmin({ children }) {
  const { isAuthenticated, loading, user } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingScreen message="Loading..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }

  if (!user?.is_admin) {
    return <Navigate to="/" replace />;
  }

  return children;
}
