import React, { useEffect } from "react";
import Navbar from "./Navbar";
import "../styles/Hero.css";
import StatsSection from "./StatsSection";
import FeaturesSection from "./FeaturesSection";
import StackScroll from "./StackScroll";
const Hero = () => {

  useEffect(() => {
    const section = document.querySelector(".hero");

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          section.classList.add("reveal");
        } else {
          section.classList.remove("reveal");
        }
      },
      { threshold: 0.5 }
    );

    observer.observe(section);

    return () => observer.disconnect();
  }, []);

  return (
    <>
      <Navbar />

      <section className="hero">

        <div className="hero-center">

          <h1 className="hero-im">I'M</h1>

          <img
            src="/headshot.webp"
            alt="hero model"
            className="hero-model"
          />

          <h1 className="hero-nexi">NEXI</h1>

        </div>
        {/* Left-top content */}
<div className="hero-left">
  
  <p className="hero-paragraph">
    Welcome to my website! Discover amazing features and creative content. We have a chabot that can understand user well and are you ready to talk.
  </p>
  <button className="hero-button">Get Started →</button>
</div>

      </section>
        <StatsSection />
       <FeaturesSection />
        <StackScroll />
        
      
    </>
  );
};

export default Hero;