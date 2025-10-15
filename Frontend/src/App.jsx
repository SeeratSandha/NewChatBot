// src/App.jsx
import { Routes, Route, BrowserRouter } from "react-router-dom";
import ChatPage from "./components/ChatPage";
import WelcomePage from "./components/WelcomePage";
import LoginPage from "./components/LoginPage";
import RegisterPage from "./components/RegisterPage";
import LandingPage from "./components/LandingPage";
export default function App() {
  return (
    <>
    
      {/* 🌌 Starry wallpaper background */}
      <div className="starry-wallpaper">
        <div className="stars"></div>
      </div>

      {/* 🧭 Define routes */}
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/welcome" element={<WelcomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/chat" element={<ChatPage />} />
      </Routes>
    </>
  );
}