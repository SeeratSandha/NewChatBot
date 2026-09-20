// Bubble-pop challenge game: pop bubbles freely, but each round asks for a
// run of specific colors ("pop 3 sage, then 4 sky..."). Sounds are
// synthesized with the Web Audio API, so no audio files are needed.
import { useState, useMemo, useRef, useEffect } from "react";

const ROWS = 6;
const COLS = 8;
const TOTAL_CELLS = ROWS * COLS;

const PALETTE = [
  { name: "sage", hex: "#8FAF88" },
  { name: "gold", hex: "#F0C36D" },
  { name: "sky", hex: "#8CA3C4" },
  { name: "plum", hex: "#C79FC2" },
  { name: "coral", hex: "#E08B72" },
  { name: "forest", hex: "#7A8D76" },
];

function SpeakerIcon({ muted }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
      <path d="M4 9v6h4l5 5V4L8 9H4Z" fill="currentColor" />
      {muted ? (
        <path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      ) : (
        <path d="M16.5 8.3a5.2 5.2 0 0 1 0 7.4M19.2 5.7a9 9 0 0 1 0 12.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      )}
    </svg>
  );
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function generateChallenge() {
  return shuffle(PALETTE).slice(0, 3).map(c => ({
    color: c.name,
    hex: c.hex,
    count: 2 + Math.floor(Math.random() * 3), // 2-4
  }));
}

// Builds a sheet that always contains enough bubbles of each required color
// to actually complete the challenge, filling the rest randomly.
function buildSheet(steps) {
  const required = steps.flatMap(s => Array.from({ length: s.count }, () => PALETTE.find(p => p.name === s.color)));
  const filler = Array.from({ length: Math.max(0, TOTAL_CELLS - required.length) }, () => PALETTE[Math.floor(Math.random() * PALETTE.length)]);
  return shuffle([...required, ...filler]).map(c => ({ popped: false, colorName: c.name, hex: c.hex }));
}

// Short synthesized blips via Web Audio — no external sound files needed.
function useSoundEffects(enabled) {
  const ctxRef = useRef(null);
  const getCtx = () => {
    if (!ctxRef.current) ctxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    return ctxRef.current;
  };

  const tone = (freqStart, freqEnd, duration, gainPeak = 0.22, delay = 0) => {
    if (!enabled) return;
    const ctx = getCtx();
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freqStart, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(freqEnd, 1), start + duration);
    gain.gain.setValueAtTime(gainPeak, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  };

  return {
    pop: () => tone(650, 180, 0.09),
    wrong: () => tone(220, 160, 0.07, 0.14),
    stepComplete: () => { tone(500, 700, 0.1); tone(700, 900, 0.12, 0.2, 0.09); },
    allComplete: () => { tone(500, 700, 0.1); tone(700, 900, 0.1, 0.22, 0.09); tone(900, 1200, 0.16, 0.22, 0.18); },
  };
}

export default function BubblePop() {
  const [soundOn, setSoundOn] = useState(() => {
    try { return localStorage.getItem("gm-sound") !== "off"; } catch { return true; }
  });
  const [steps, setSteps] = useState(generateChallenge);
  const [sheet, setSheet] = useState(() => buildSheet(steps));
  const [stepIndex, setStepIndex] = useState(0);
  const [stepProgress, setStepProgress] = useState(0);
  const [poppedCount, setPoppedCount] = useState(0);
  const [shakeIndex, setShakeIndex] = useState(null);
  const shakeTimeoutRef = useRef(null);

  const sound = useSoundEffects(soundOn);

  useEffect(() => {
    try { localStorage.setItem("gm-sound", soundOn ? "on" : "off"); } catch { /* ignore */ }
  }, [soundOn]);

  const complete = stepIndex >= steps.length;
  const currentStep = steps[stepIndex];

  useEffect(() => () => clearTimeout(shakeTimeoutRef.current), []);

  // Only the active step's color can actually be popped — this guarantees a
  // color reserved for a later step can never get wasted on a stray click,
  // which would otherwise leave the challenge impossible to finish.
  const pop = (i) => {
    if (sheet[i].popped || complete) return;

    if (sheet[i].colorName !== currentStep.color) {
      sound.wrong();
      clearTimeout(shakeTimeoutRef.current);
      setShakeIndex(i);
      shakeTimeoutRef.current = setTimeout(() => setShakeIndex(null), 350);
      return;
    }

    setSheet(prev => prev.map((b, idx) => (idx === i ? { ...b, popped: true } : b)));
    setPoppedCount(c => c + 1);
    sound.pop();

    const nextProgress = stepProgress + 1;
    if (nextProgress >= currentStep.count) {
      const isLastStep = stepIndex + 1 >= steps.length;
      setStepProgress(0);
      setStepIndex(idx => idx + 1);
      isLastStep ? sound.allComplete() : sound.stepComplete();
    } else {
      setStepProgress(nextProgress);
    }
  };

  const newChallenge = () => {
    const next = generateChallenge();
    setSteps(next);
    setSheet(buildSheet(next));
    setStepIndex(0);
    setStepProgress(0);
    setPoppedCount(0);
  };

  return (
    <div className="gm-bubblepop">
      <div className="gm-bubble-toolbar">
        <p className="gm-game-sub" style={{ margin: 0 }}>
          {complete ? "Challenge complete!" : `Only ${currentStep.color} bubbles will pop right now.`}
        </p>
        <button className="gm-sound-btn" onClick={() => setSoundOn(s => !s)} title={soundOn ? "Mute" : "Unmute"}>
          <SpeakerIcon muted={!soundOn} />
        </button>
      </div>

      {!complete && (
        <div className="gm-challenge-bar">
          {steps.map((s, i) => (
            <div
              key={i}
              className={`gm-challenge-chip ${i === stepIndex ? "gm-challenge-chip--active" : ""} ${i < stepIndex ? "gm-challenge-chip--done" : ""}`}
            >
              <span className="gm-challenge-dot" style={{ background: s.hex }} />
              <span>{i < stepIndex ? `${s.count}/${s.count}` : i === stepIndex ? `${stepProgress}/${s.count}` : `${s.count}`} {s.color}</span>
            </div>
          ))}
        </div>
      )}

      {complete ? (
        <div className="gm-complete-card">
          <span className="gm-complete-check">✓</span>
          <h3 className="gm-complete-title">Nicely popped!</h3>
          <p className="gm-complete-sub">You cleared every color challenge.</p>
          <button className="gm-primary-btn-alt" onClick={newChallenge}>Start New Game</button>
        </div>
      ) : (
        <div className="gm-bubble-grid" style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}>
          {sheet.map((b, i) => {
            const isTarget = b.colorName === currentStep.color;
            return (
              <button
                key={i}
                className={[
                  "gm-bubble",
                  b.popped && "gm-bubble--popped",
                  !b.popped && !isTarget && "gm-bubble--waiting",
                  shakeIndex === i && "gm-bubble--shake",
                ].filter(Boolean).join(" ")}
                style={{ "--bubble-color": b.hex }}
                onClick={() => pop(i)}
                aria-label={`${b.colorName} bubble`}
                title={isTarget ? undefined : `Not now — waiting for ${currentStep.color}`}
              />
            );
          })}
        </div>
      )}

      <div className="gm-game-footer">
        <span className="gm-game-stat">{poppedCount} popped</span>
        <button className="gm-reset-btn" onClick={newChallenge}>New Challenge</button>
      </div>
    </div>
  );
}
