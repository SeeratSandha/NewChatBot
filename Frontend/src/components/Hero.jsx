import React from "react";
import Navbar from "./Navbar";
import "../styles/Hero.css";
import StatsSection from "./StatsSection";
import FeaturesSection from "./FeaturesSection";
import { useNavigate } from "react-router-dom";

const Hero = () => {
  const navigate = useNavigate();

  return (
    <>
      <section className="hero">
        <Navbar />

        <img src="/hero-eucalyptus.jpg" alt="Nexi AI companion" className="hero-bg-image" />
        <div className="hero-overlay" />

        <div className="hero-content">
          <h1 className="hero-headline">Meet Nexi</h1>
          <p className="hero-subtitle">Your Emotionally Intelligent AI Companion</p>
          <button className="hero-cta" onClick={() => navigate("/login")}>
            Get Started →
          </button>
        </div>
      </section>

      <StatsSection />
      <FeaturesSection />
    </>
  );
};

export default Hero;
