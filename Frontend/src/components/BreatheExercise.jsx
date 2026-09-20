// Guided box-breathing exercise: Inhale -> Hold -> Exhale -> Hold, 4s each,
// looping. The circle's CSS scale is driven by the current phase.
import { useState, useEffect, useRef } from "react";

const PHASES = [
  { name: "Inhale", seconds: 4, scale: 1.35 },
  { name: "Hold", seconds: 4, scale: 1.35 },
  { name: "Exhale", seconds: 4, scale: 0.85 },
  { name: "Hold", seconds: 4, scale: 0.85 },
];

export default function BreatheExercise() {
  const [running, setRunning] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(PHASES[0].seconds);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (!running) return;
    intervalRef.current = setInterval(() => {
      setSecondsLeft(prev => {
        if (prev > 1) return prev - 1;
        setPhaseIdx(i => (i + 1) % PHASES.length);
        return PHASES[(phaseIdx + 1) % PHASES.length].seconds;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, phaseIdx]);

  const start = () => {
    setPhaseIdx(0);
    setSecondsLeft(PHASES[0].seconds);
    setRunning(true);
  };
  const stop = () => {
    setRunning(false);
    clearInterval(intervalRef.current);
    setPhaseIdx(0);
    setSecondsLeft(PHASES[0].seconds);
  };

  const phase = PHASES[phaseIdx];

  return (
    <div className="an-breathe">
      <p className="an-breathe-intro">
        A slow, guided breathing exercise to help you reset — box breathing,
        4 seconds per step.
      </p>

      <div className="an-breathe-stage">
        <div
          className={`an-breathe-ring ${running ? "an-breathe-ring--active" : ""}`}
          style={{
            transform: `scale(${running ? phase.scale : 1})`,
            transitionDuration: running ? `${phase.seconds}s` : "0.6s",
          }}
        >
          <div className="an-breathe-core">
            <span className="an-breathe-phase">{running ? phase.name : "Ready?"}</span>
            {running && <span className="an-breathe-count">{secondsLeft}</span>}
          </div>
        </div>
      </div>

      <button className="an-breathe-btn" onClick={running ? stop : start}>
        {running ? "Stop" : "Start Breathing"}
      </button>
    </div>
  );
}
