import { useNavigate } from "react-router-dom";

const Navbar = () => {
  const navigate = useNavigate();
  return (
    <nav className="flex w-screen gap-4  text-black p-4 ">
      <button onClick={() => navigate("/")}>Home</button>
      <button onClick={() => navigate("/signup")}>Signup</button>
      <button onClick={() => navigate("/log-in")}>Login</button>
    </nav>
  );
};

export default Navbar;
