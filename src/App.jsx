import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import Signup from "./pages/Signup.jsx";
import Produce from "./pages/Produce.jsx";
import { AI_Consultation } from "./pages/AI_Consultation.jsx";
import ConsultationView from "./pages/ConsultationView.jsx";
import BlogDetails from "./pages/BlogDetails.jsx";
import Blog from "./pages/Blog.jsx";

import { BrowserRouter, Routes, Route } from "react-router-dom";
import UserProfile from "./pages/UserProfile.jsx";
import Equipment from "./pages/Equipment.jsx";
import ProduceDetails from "./pages/ProduceDetails";
import Checkout from "./pages/Checkout.jsx";
import CartPage from "./pages/CartPage";
import EquipmentDetails from "./pages/EquipmentDetails";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />
        <Route path="/produce" element={<Produce />} />
        <Route path="/ai-consultation" element={<AI_Consultation />} />
        <Route path="/ai-consultation/:id" element={<ConsultationView />} />
        <Route path="/blog" element={<Blog />} />

        <Route path="/equipment" element={<Equipment />} />
        <Route path="/equipment/:id" element={<EquipmentDetails />} />

        {/* User Profile */}
        <Route path="/profile" element={<UserProfile />} />
        <Route path="/blog/:id" element={<BlogDetails />} />

        {/*productDetails*/}
        <Route path="/produce/:id" element={<ProduceDetails />} />

        {/*checkout*/}
        <Route path="/checkout" element={<Checkout />} />

        {/*cartpage*/}
        <Route path="/cart" element={<CartPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
