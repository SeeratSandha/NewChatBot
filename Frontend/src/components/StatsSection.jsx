import React, { useEffect, useRef, useState } from "react";
import CountUp from "react-countup";
import "../styles/StatsSection.css";
import NexiStatsChart from "./NexiStatsChart";
const StatsSection = () => {

  const sectionRef = useRef(null);
  const [start, setStart] = useState(false);

  useEffect(() => {

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStart(true);
          observer.disconnect(); // run only once
        }
      },
      { threshold: 0.5 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

  }, []);

  return (
    <section className="stats-section" ref={sectionRef}>

      <div className="stats-image">
        <NexiStatsChart />
      </div>

      <div className="stats-content">
        <h2 className="stats-title">
          Here’s the performance you can actually count on. Fast responses,
          precise accuracy, and smooth model coordination.
        </h2>

        <div className="stats-row">

          <div className="stat-item">
            <h3 className="stat-number">
              1.2s
            </h3>
            <p className="stat-label">Average Response Time</p>
          </div>

          <div className="stat-item">
            <h3 className="stat-number">
              {start && <CountUp end={98} duration={4} />}%
            </h3>
            <p className="stat-label">Response Accuracy</p>
          </div>

          <div className="stat-item">
            <h3 className="stat-number">
              97%
            </h3>
            <p className="stat-label">Model Coordination Rate</p>
          </div>

        </div>
      </div>

    </section>
  );
};

export default StatsSection;