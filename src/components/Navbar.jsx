import { Link, useNavigate } from "react-router-dom";
import Button from "../components/Button";
import axios from "axios";

const base_url = import.meta.env.VITE_BASE_API;

export default function Navbar() {
  const navigate = useNavigate();
  const isLoggedIn = localStorage.getItem("token"); // check login by token

  const handleLogout = async () => {
    try {
      await axios.post(
        `${base_url}/api/logout`,
        {},
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`, // send token
          },
        }
      );

      // Clear localStorage
      localStorage.removeItem("token");
      localStorage.removeItem("userId");
      localStorage.removeItem("loggedIn");

      // Redirect to Home
      navigate("/");
    } catch (err) {
      console.error("Logout failed:", err.response?.data || err.message);
    }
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
                  src="/image/user-avater.png" 
                  className="h-10 w-10 rounded full border-2 border-green-600 hover:opacity-80 transition" 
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
