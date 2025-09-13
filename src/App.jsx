import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import Signup from "./pages/Signup.jsx";
import Produce from "./pages/Produce.jsx";
import { AI_Consultation } from "./pages/AI_Consultation.jsx";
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
      </Routes>
    </BrowserRouter>
  );
}

export default App;
