import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { DotLottieReact } from "@lottiefiles/dotlottie-react";
import "../styles/landingPage.css";

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="landing-container">
      {/* Starry Background */}
      <div className="starry-wallpaper">
        <div className="stars"></div>
      </div>

      {/* Robot Animation */}
      <motion.div
        initial={{ y: -20 }}
        animate={{ y: 20 }}
        transition={{ repeat: Infinity, repeatType: "reverse", duration: 2 }}
        className="robot-container"
      >
        <DotLottieReact
          src="https://lottie.host/a7baea60-0e66-4233-b053-0e1c629987e4/nvpn5mTS3i.lottie"
          loop
          autoplay
          style={{ width: 200, height: 200 }}
        />
      </motion.div>

      {/* Nexi Title */}
      <h1 className="landing-title">
        NEXI
      </h1>

      {/* Tagline */}
      <p className="landing-tagline">Your emotion-aware AI companion</p>

      {/* Enter Chat Button */}
      <button
        className="landing-btn"
        onClick={() => navigate("/welcome")}
      >
        Activate
      </button>
    </div>
  );
}