import React, { useEffect, useRef, useState } from "react";
import { PieChart, Pie, Cell } from "recharts";
import "../styles/NexiStatsChart.css";

const finalStats = [
  { value: 98, color: "#7A8D76", clockwise: true },  // Accuracy
  { value: 97, color: "#4A4540", clockwise: false }  // Response Rate
];

const NexiStatsChart = () => {
  const ref = useRef(null);
  const [stats, setStats] = useState(finalStats.map(s => ({ ...s, value: 0 })));
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          animate();
          observer.disconnect();
        }
      },
      { threshold: 0.5 }
    );
    if (ref.current) observer.observe(ref.current);
  }, []);

  const animate = () => {
    let progress = 0;
    const interval = setInterval(() => {
      progress += 2;
      setStats(
        finalStats.map(stat => ({
          ...stat,
          value: Math.min(stat.value, (stat.value * progress) / 100)
        }))
      );
      if (progress >= 100) {
        clearInterval(interval);
        setVisible(true);
      }
    }, 25);
  };

  return (
    <div className="nexi-chart" ref={ref}>
      <PieChart width={340} height={340}>
        {stats.map((ring, index) => {
          const data = [
            { value: ring.value },
            { value: 100 - ring.value }
          ];
          const startAngle = ring.clockwise ? 90 : -90;
          const endAngle = ring.clockwise ? -270 : 270;

          return (
            <Pie
              key={index}
              data={data}
              dataKey="value"
              cx="50%"
              cy="50%"
              startAngle={startAngle}
              endAngle={endAngle}
              innerRadius={90 + index * 45}
              outerRadius={120 + index * 45}
              cornerRadius={20}  // rounded ends
              stroke="none"
              isAnimationActive={false}
            >
              <Cell fill={ring.color} />
              <Cell fill="transparent" />
            </Pie>
          );
        })}
      </PieChart>

      <div className="nexi-center">
        <h1>Very Reliable</h1>
      </div>
    
    <div className="nexi-legend">
    <div className="legend-item">
      <span className="legend-dot" style={{ backgroundColor: "#7A8D76" }}></span>
      <span>Accuracy</span>
    </div>
    <div className="legend-item">
      <span className="legend-dot" style={{ backgroundColor: "#4A4540" }}></span>
      <span>Response Rate</span>
    </div>
  </div>
  </div>
  );
};

export default NexiStatsChart;