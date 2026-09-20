// src/components/GamesPage.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { auth } from "../firebase";
import ProfileMenu from "./ProfileMenu";
import BubblePop from "./games/BubblePop";
import MemoryMatch from "./games/MemoryMatch";
import ZenGarden from "./games/ZenGarden";
import "../styles/GamesPage.css";

const GAMES = [
  { id: "bubble", title: "Bubble Pop", tagline: "A quiet fidget toy for restless hands.", icon: "○", Component: BubblePop },
  { id: "memory", title: "Feelings Match", tagline: "A calm memory game with mood faces.", icon: "◇", Component: MemoryMatch },
  { id: "garden", title: "Zen Garden", tagline: "Water a little plant, no rush at all.", icon: "❀", Component: ZenGarden },
];

export default function GamesPage() {
  const navigate = useNavigate();
  const [activeGame, setActiveGame] = useState(null);

  const game = GAMES.find(g => g.id === activeGame);

  return (
    <div className="gm-page">
      <header className="gm-nav">
        <span className="gm-nav-logo">Nexi</span>
        <div className="gm-nav-links">
          <button className="gm-nav-link" onClick={() => navigate("/chat")}>Chat</button>
          <button className="gm-nav-link" onClick={() => navigate("/analytics")}>Analytics</button>
          <button className="gm-nav-link gm-nav-link--active">Games</button>
        </div>
        <ProfileMenu onLogout={() => auth.signOut().then(() => navigate("/login"))} />
      </header>

      <div className="gm-container">
        {!game ? (
          <>
            <div className="gm-page-header">
              <h1 className="gm-page-title">Take a little break</h1>
              <p className="gm-page-sub">A few low-pressure games to unwind between conversations.</p>
            </div>
            <div className="gm-game-grid">
              {GAMES.map(g => (
                <button key={g.id} className="gm-game-card" onClick={() => setActiveGame(g.id)}>
                  <span className="gm-game-card-icon">{g.icon}</span>
                  <h3 className="gm-game-card-title">{g.title}</h3>
                  <p className="gm-game-card-tagline">{g.tagline}</p>
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="gm-game-view">
            <button className="gm-back-btn" onClick={() => setActiveGame(null)}>← Back to Games</button>
            <h2 className="gm-game-title">{game.title}</h2>
            <game.Component />
          </div>
        )}
      </div>
    </div>
  );
}
