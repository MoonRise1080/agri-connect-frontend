import { Link, useNavigate } from "react-router-dom";
import Button from "@/components/Button";
import { useAuth } from "@/context/authContext";

export default function Navbar() {
  const navigate = useNavigate();
  const { isAuthenticated: isLoggedIn, user, logout } = useAuth();

  // Always ends the session locally, even if the server call fails
  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <nav className="w-full bg-white border-b border-gray-200 px-4 py-3 rounded-xl">
      <div className="mx-auto flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-green-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">🌾</span>
          </div>
          <span className="text-xl font-semibold text-gray-900">
            AgriConnect
          </span>
        </Link>

        {/* Navigation Links */}
        <div className="hidden md:flex items-center space-x-8 ml-8">
          <Link
            to="/"
            className="text-gray-700 hover:text-green-600 font-medium"
          >
            Home
          </Link>
          <Link
            to="/produce"
            className="text-gray-700 hover:text-green-600 font-medium"
          >
            Produce Market
          </Link>
          <Link
            to="/ai-consultation"
            className="text-gray-700 hover:text-green-600 font-medium"
          >
            AI Consultation
          </Link>
          <Link
            to="/blog"
            className="text-gray-700 hover:text-green-600 font-medium"
          >
            Agri-Blog
          </Link>
          <Link
            to="/equipment"
            className="text-gray-700 hover:text-green-600 font-medium"
          >
            Equipment
          </Link>
          <Link
            to="/cart"
            className="text-gray-700 hover:text-green-600 font-medium"
          >
            Produce Cart
          </Link>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center space-x-4">
          {!isLoggedIn ? (
            <>
              <Button variant="ghost" to="/login">
                Sign In
              </Button>
              <Button variant="default" to="/signup">
                Join AgriConnect
              </Button>
            </>
          ) : (
            <>
              <Link to="/profile">
                <img
                  src={user?.avatar_url || "/images/user-avatar.png"}
                  alt="Profile"
                  className="h-10 w-10 rounded-full border-2 border-green-600 hover:opacity-80 transition"
                />
              </Link>
              <Button variant="default" onClick={handleLogout}>
                Logout
              </Button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
