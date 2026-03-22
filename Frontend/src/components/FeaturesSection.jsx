import React from "react";
import "../styles/FeaturesSection.css";

const FeaturesSection = () => {
 
  
  return (
    <section className="features-section">

      {/* LINE AT TOP OF POWERFUL FEATURES SECTION */}
      <div className="line-top-section"></div>

      {/* LEFT SIDE */}
      <div className="features-left">

        {/* Dot + Label */}
        <div className="label-row">
          <div className="dot"></div>
          <span className="label-text">Powerful Features</span>
        </div>

        {/* Main Title */}
        <h1 className="main-title">
          Transform the way you interact with intelligent systems
        </h1>

        {/* Input Button */}
        <div className="input-box">
          <input type="text" value="Active Models" readOnly />
        </div>

        {/* Feature Blocks */}
        <div className="feature-block">
          <div className="line line-1"></div>
          <h2>Advanced AI Processing</h2>
          <p>the workflow where a client sends a request to a server via an API endpoint, which then validates, authorizes, and executes specific operations—such as retrieving, creating, or updating data—before returning a result. This enables automated communication between software, allowing systems to exchange data or trigger functions securely and efficiently over the internet</p>
        </div>

        <div className="feature-block">
          <div className="line line-2"></div>
          <h3>Real-time Insights</h3>
        </div>

        <div className="feature-block">
          <div className="line line-3"></div>
          <h3>Seamless Integration</h3>
        </div>

        <div className="feature-block">
          <div className="line line-4"></div>
          <h3>Scalable Architecture</h3>
        </div>

        

      </div>

      {/* RIGHT SIDE IMAGE */}
      <div className="features-right">
      </div>
      
      <div className="glass-blob"></div>
      <div className="blob-small"></div>
      <div className="side-small"></div>
    </section>
  );
};

export default FeaturesSection;