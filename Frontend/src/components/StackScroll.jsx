import React, { useEffect, useRef } from "react";
import "../styles/StackScroll.css";

const cardsData = [
  {
    title: "Collaborative partnership",
    text: "We partner with you every step of the way, combining your vision with our creative expertise.",
    img: "https://cdn.prod.website-files.com/69736553bfc15a4512ac8e82/69736553bfc15a4512ac916f_idotive-service-image-one.webp"
  },
  {
    title: "Results-driven design",
    text: "We create performance-driven designs that go beyond visuals.",
    img: "https://cdn.prod.website-files.com/69736553bfc15a4512ac8e82/69736553bfc15a4512ac916e_idotive-service-image-two.webp"
  },
  {
    title: "Strategic creativity",
    text: "We turn creative ideas into strategic outcomes combining insight and design.",
    img: "https://cdn.prod.website-files.com/69736553bfc15a4512ac8e82/69736553bfc15a4512ac916c_idotive-service-image.webp"
  }
];

const StackScroll = () => {
  const containerRef = useRef(null);
  const cardsRef = useRef([]);

  useEffect(() => {
    const handleScroll = () => {
      if (!containerRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      const scrollHeight = rect.height - window.innerHeight;
      const progress = Math.max(0, Math.min(-rect.top / scrollHeight, 1));

      cardsRef.current.forEach((card, i) => {
        if (!card) return;

        const step = 1 / cardsData.length;
        const start = i * step;
        const nextTrigger = (i + 1) * step;

        // 1. ARRIVAL (Coming from 140vh to 0vh)
        // We use 140vh to ensure a physical gap between it and the card above
        const arrivalProgress = Math.max(0, Math.min((progress - start) / (step * 0.5), 1));
        
        // 2. EXIT (Triggered by the next card's arrival)
        const exitProgress = Math.max(0, Math.min((progress - nextTrigger) / (step * 0.5), 1));

        let ty, tz, scale, opacity, filter, rotateX;

        const easeArr = 1 - Math.pow(1 - arrivalProgress, 3);
        const easeExt = Math.pow(exitProgress, 2);

        // --- THE GAP PHYSICS ---
        // We start from 140vh so it's "off-stage" below the center card.
        // It arrives at 0 (center), then exits to -140vh (above).
        ty = (140 * (1 - easeArr)) - (easeExt * 140);
        tz = (-500 * (1 - easeArr)) - (easeExt * 800);
        scale = (0.8 + (0.2 * easeArr)) - (easeExt * 0.3);
        rotateX = (30 * (1 - easeArr)) - (easeExt * 20);
        
        // BLUR LOGIC: Sharp until it starts exiting
        opacity = arrivalProgress - (easeExt * 1.5);
        
        if (progress > nextTrigger) {
          filter = `blur(${easeExt * 20}px)`; // Blurs as it goes UP and BACK
        } else {
          filter = "blur(0px)"; // Crystal clear while arriving/docked
        }

        card.style.transform = `perspective(2000px) translateY(${ty}vh) translateZ(${tz}px) rotateX(${rotateX}deg) scale(${scale})`;
        card.style.opacity = opacity;
        card.style.filter = filter;
      });
    };

    window.addEventListener("scroll", handleScroll);
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="idotive-container" ref={containerRef}>
      <div className="sticky-wrapper">
        <div className="header-content">
          
        </div>
        <div className="cards-stage">
          {cardsData.map((card, i) => (
            <div key={i} className="idotive-card" ref={el => cardsRef.current[i] = el} style={{ zIndex: i }}>
              <div className="card-inner">
                <img src={card.img} alt={card.title} />
                <div className="card-overlay">
                  <h3>{card.title}</h3>
                  <p>{card.text}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default StackScroll;