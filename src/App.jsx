import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import Signup from "./pages/Signup.jsx";
import Produce from "./pages/Produce.jsx";
import { AI_Consultation } from "./pages/AI_Consultation.jsx";
import BlogDetails from "./pages/BlogDetails.jsx";
import Blog from "./pages/Blog.jsx";

import { BrowserRouter, Routes, Route } from "react-router-dom";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />
        <Route path="/produce" element={<Produce />} />
        <Route path="/ai-consultation" element={<AI_Consultation />} />
        <Route path="/blog" element={<Blog />} />
        <Route path="/blog/:id" element={<BlogDetails />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
