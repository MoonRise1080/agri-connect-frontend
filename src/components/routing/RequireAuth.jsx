import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/authContext";
import LoadingScreen from "@/components/LoadingScreen";

/** Sends guests to /login and brings them back afterwards. */
export default function RequireAuth({ children }) {
  const { isAuthenticated, loading } = useAuth();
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

  return children;
}
