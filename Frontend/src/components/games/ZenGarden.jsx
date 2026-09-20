// A slow, low-stakes idle clicker — water a little plant in an illustrated
// sunflower garden and watch it grow through stages. No fail state, just a
// calm loop.
import { useState } from "react";

const STAGES = [
  { name: "Seed", drops: 0 },
  { name: "Sprout", drops: 5 },
  { name: "Sapling", drops: 12 },
  { name: "Budding", drops: 22 },
  { name: "In Bloom", drops: 35 },
];

function SunflowerHead({ x = 0, y = 0, scale = 1, smile = false }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g fill="#F6C445">
        {[0, 45, 90, 135, 180, 225, 270, 315].map(angle => (
          <ellipse key={angle} rx="8" ry="14" transform={`rotate(${angle}) translate(0 -18)`} />
        ))}
      </g>
      <circle r="12" fill="#8C6229" />
      <circle r="12" fill="none" stroke="#6E4A1E" strokeWidth="1" opacity="0.4" />
      {smile && (
        <>
          <circle cx="-4" cy="-2" r="1.4" fill="#4A3020" />
          <circle cx="4" cy="-2" r="1.4" fill="#4A3020" />
          <path d="M-4.5 3q4.5 4 9 0" stroke="#4A3020" strokeWidth="1.3" strokeLinecap="round" fill="none" />
        </>
      )}
    </g>
  );
}

function Sunflower({ x, y, scale = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M0 26v50" stroke="#7A8D76" strokeWidth="4" strokeLinecap="round" />
      <path d="M0 46c-9-3-14 3-14 10 9 3 14-3 14-10Z" fill="#8FAF88" />
      <SunflowerHead />
    </g>
  );
}

function Bunny({ x, y }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="0" cy="6" rx="12" ry="9" fill="#F7F1E6" />
      <ellipse cx="-6" cy="-10" rx="3.5" ry="12" fill="#F7F1E6" transform="rotate(-12 -6 -10)" />
      <ellipse cx="4" cy="-11" rx="3.5" ry="12" fill="#F7F1E6" transform="rotate(8 4 -11)" />
      <circle cx="-4" cy="0" r="1.4" fill="#4A3B2E" />
      <circle cx="3" cy="0" r="1.4" fill="#4A3B2E" />
      <ellipse cx="-8" cy="4" rx="2" ry="1.4" fill="#F0AFA0" opacity="0.6" />
      <ellipse cx="7" cy="4" rx="2" ry="1.4" fill="#F0AFA0" opacity="0.6" />
    </g>
  );
}

function Bird({ x, y }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="0" cy="0" rx="7" ry="5.5" fill="#E9A08C" />
      <circle cx="6" cy="-3" r="4" fill="#E9A08C" />
      <path d="M9 -3l4 1-4 1Z" fill="#D9793F" />
      <path d="M-6 0c-3 2-3 5 0 6 2-2 2-4 0-6Z" fill="#F3D9C2" />
    </g>
  );
}

function GardenScene({ stageIndex }) {
  return (
    <svg width="440" height="352" viewBox="0 0 300 240">
      <defs>
        <linearGradient id="gm-zg-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FBE7CE" />
          <stop offset="55%" stopColor="#FCF3E4" />
          <stop offset="100%" stopColor="#F3F8ED" />
        </linearGradient>
        <linearGradient id="gm-zg-grass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#A3C88F" />
          <stop offset="100%" stopColor="#82AD6C" />
        </linearGradient>
        <linearGradient id="gm-zg-pot" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#D9A75C" />
          <stop offset="100%" stopColor="#B5813A" />
        </linearGradient>
        <radialGradient id="gm-zg-sun-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FBE28A" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#FBE28A" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* warm golden-hour sky */}
      <rect x="0" y="0" width="300" height="240" rx="24" fill="url(#gm-zg-sky)" />

      {/* sun */}
      <circle cx="252" cy="42" r="34" fill="url(#gm-zg-sun-glow)" />
      <circle cx="252" cy="42" r="13" fill="#F6D06B" />

      {/* soft clouds */}
      <g fill="#fff" opacity="0.75">
        <ellipse cx="52" cy="34" rx="20" ry="10" />
        <ellipse cx="68" cy="28" rx="14" ry="8" />
      </g>

      {/* rolling grass hills */}
      <path d="M0 178c50-16 100-16 150-4s100 12 150-4v70H0Z" fill="url(#gm-zg-grass)" />
      <path d="M0 190c50-10 100-10 150-2s100 8 150-2v52H0Z" fill="#729859" opacity="0.55" />

      {/* sunflowers framing the scene */}
      <Sunflower x={34} y={60} scale={0.85} />
      <Sunflower x={266} y={120} scale={0.7} />
      <Sunflower x={16} y={140} scale={0.6} />

      {/* little flower dots on the grass */}
      <g fill="#F0C36D">
        <circle cx="100" cy="214" r="3" />
        <circle cx="230" cy="206" r="3" />
      </g>
      <g fill="#E08B72">
        <circle cx="120" cy="222" r="3" />
        <circle cx="210" cy="220" r="3" />
      </g>

      {/* garden critters */}
      <Bunny x={238} y={198} />
      <Bird x={64} y={92} />

      {/* pot */}
      <ellipse cx="150" cy="212" rx="30" ry="6" fill="#4A4540" opacity="0.12" />
      <path d="M126 188h48l-5 26a7 7 0 0 1-7 6h-24a7 7 0 0 1-7-6l-5-26Z" fill="url(#gm-zg-pot)" />
      <path d="M123 188h54l-2 8h-50l-2-8Z" fill="#8C6229" />

      {/* plant, grown in stages */}
      {stageIndex >= 1 && (
        <path d="M150 188V138" stroke="#7A8D76" strokeWidth="4" strokeLinecap="round" />
      )}
      {stageIndex >= 2 && (
        <>
          <path d="M150 164c-11-4-20-2-24 7 11 4 20 0 24-7Z" fill="#8FAF88" />
          <path d="M150 155c11-4 20-1 23 8-11 3-20-1-23-8Z" fill="#7A8D76" />
        </>
      )}
      {stageIndex >= 3 && (
        <path d="M150 138V110" stroke="#7A8D76" strokeWidth="4" strokeLinecap="round" />
      )}
      {stageIndex >= 3 && stageIndex < 4 && (
        <circle cx="150" cy="104" r="9" fill="#A8CBA0" />
      )}
      {stageIndex >= 4 && (
        <SunflowerHead x={150} y={104} scale={1.15} smile />
      )}
    </svg>
  );
}

export default function ZenGarden() {
  const [drops, setDrops] = useState(0);

  const stageIndex = [...STAGES].reverse().findIndex(s => drops >= s.drops);
  const currentIndex = STAGES.length - 1 - stageIndex;
  const stage = STAGES[currentIndex];
  const nextStage = STAGES[currentIndex + 1];
  const maxed = !nextStage;

  const water = () => setDrops(d => d + 1);
  const reset = () => setDrops(0);

  return (
    <div className="gm-garden">
      <p className="gm-game-sub">A little water goes a long way — no rush.</p>
      <div className="gm-garden-plant">
        <GardenScene stageIndex={currentIndex} />
      </div>
      <p className="gm-garden-stage">{stage.name}</p>
      {!maxed && (
        <div className="gm-garden-progress">
          <div
            className="gm-garden-progress-fill"
            style={{ width: `${Math.min(100, ((drops - stage.drops) / (nextStage.drops - stage.drops)) * 100)}%` }}
          />
        </div>
      )}
      <button className="gm-water-btn" onClick={water}>💧 Give Water</button>

      <div className="gm-game-footer">
        <span className="gm-game-stat">{drops} drops given</span>
        <button className="gm-reset-btn" onClick={reset}>Plant a New Seed</button>
      </div>
    </div>
  );
}
