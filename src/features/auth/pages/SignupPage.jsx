import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import SignupForm from "../components/SignupForm";
import BackToHomeLink from "../components/BackToHomeLink";
import { safeRedirect } from "../safeRedirect";

// Full-page signup, reached from the login page's "Sign up" link.
// The Navbar's "Join AgriConnect" button opens SignupDialog instead.
const Signup = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = safeRedirect(searchParams.get("redirect"));

  return (
    <div className="relative flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-green-50 px-4 pb-4 pt-16">
      <BackToHomeLink />
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md rounded-2xl bg-surface p-6 shadow-lg"
      >
        <div className="w-full max-w-md bg-green-50 rounded-2xl shadow-lg p-6">
          <h2 className="text-2xl font-bold text-center text-gray-800 mb-6">
            Create an Account
          </h2>
          <SignupForm onSuccess={() => navigate(redirectTo, { replace: true })} />
        </div>
      </motion.div>
    </div>
  );
};

export default Signup;
