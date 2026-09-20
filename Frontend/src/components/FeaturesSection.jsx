import React from "react";
import { useNavigate } from "react-router-dom";
import "../styles/FeaturesSection.css";

const FeaturesSection = () => {
  const navigate = useNavigate();

  return (
    <section className="features-section" id="about">

      {/* ABOUT ROW */}
      <div className="about-row">
        <div className="about-left">
          <h1 className="about-title">About Nexi</h1>
          <p className="about-eyebrow">Our Story</p>
        </div>

        <div className="about-right">
          <p className="about-description">
            Nexi is your emotionally intelligent AI companion, built to understand how
            you're feeling and respond with genuine care. Every conversation is analyzed
            in real time so you always get a reply that fits the moment.
          </p>
          <button className="about-btn" onClick={() => navigate("/about")}>Learn More</button>
        </div>
      </div>

      {/* WHY CHOOSE US ROW */}
      <div className="why-row">
        <h2 className="why-title">Why Choose Us</h2>
        <span className="why-label">Our Advantages</span>
      </div>

      <div className="why-grid">
        <div className="why-card">
          <div className="why-line"></div>
          <h3>Real-time Insights</h3>
          <p>Live emotion detection and scoring on every message you send.</p>
        </div>

        <div className="why-card">
          <div className="why-line"></div>
          <h3>Seamless Integration</h3>
          <p>Switch between AI models without losing context or history.</p>
        </div>

        <div className="why-card">
          <div className="why-line"></div>
          <h3>Scalable Architecture</h3>
          <p>Built to grow from a single conversation into a full analytics dashboard.</p>
        </div>
      </div>

    </section>
  );
};

export default FeaturesSection;
