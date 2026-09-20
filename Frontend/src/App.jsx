// src/App.jsx
import { useState, useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "./firebase";
import ChatPage from "./components/ChatPage";
import WelcomePage from "./components/WelcomePage";
import LoginPage from "./components/LoginPage";
import RegisterPage from "./components/RegisterPage";
import Hero from "./components/Hero";
import AnalyticsPage from "./components/AnalyticsPage";
import GamesPage from "./components/GamesPage";
import ContactPage from "./components/ContactPage";
import AboutPage from "./components/AboutPage";

// Gates a route behind a real Firebase login — without this, pages like
// ChatPage silently skip saving anything because there's no logged-in user.
function RequireAuth({ children }) {
  const [status, setStatus] = useState("checking"); // checking | authed | anon

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setStatus(user ? "authed" : "anon");
    });
    return unsubscribe;
  }, []);

  if (status === "checking") return null;
  if (status === "anon") return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <>
      {/* 🌌 Starry wallpaper background */}
      <div className="starry-wallpaper">
        <div className="stars"></div>
      </div>

      {/* 🧭 Define routes */}
      <Routes>
        <Route path="/" element={<Hero />} />
        <Route path="/welcome" element={<WelcomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/landing" element={<Hero />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/chat" element={<RequireAuth><ChatPage /></RequireAuth>} />
        <Route path="/analytics" element={<RequireAuth><AnalyticsPage /></RequireAuth>} />
        <Route path="/games" element={<RequireAuth><GamesPage /></RequireAuth>} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/about" element={<AboutPage />} />
      </Routes>
    </>
  );
}
