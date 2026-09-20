// Flip-card memory game using the same mood-face icons as the analytics
// calendar — find all 6 matching pairs. Styled as a little scene with a
// level panel, star rating, and an ornate board, echoing a classic
// match-game UI but in Nexi's warm sage/cream palette.
import { useState, useEffect, useRef } from "react";
import { renderMoodFace, MOOD_ORDER } from "../moodFaces";

const PAIR_EMOTIONS = MOOD_ORDER.slice(0, 6);

function shuffledDeck() {
  const pairs = PAIR_EMOTIONS.flatMap(emotion => [
    { emotion, key: `${emotion}-a` },
    { emotion, key: `${emotion}-b` },
  ]);
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
  }
  return pairs;
}

function starsForMoves(moves, pairCount) {
  if (moves === 0) return 0;
  if (moves <= pairCount) return 3;
  if (moves <= pairCount * 1.6) return 2;
  return moves <= pairCount * 2.4 ? 1 : 0;
}

export default function MemoryMatch() {
  const [deck, setDeck] = useState(shuffledDeck);
  const [flipped, setFlipped] = useState([]); // indices currently face-up, not yet matched
  const [matched, setMatched] = useState(new Set());
  const [moves, setMoves] = useState(0);
  const [round, setRound] = useState(1);
  const [justMatched, setJustMatched] = useState([]); // indices sparkling right now
  const timeoutRef = useRef(null);
  const sparkleRef = useRef(null);

  useEffect(() => () => {
    clearTimeout(timeoutRef.current);
    clearTimeout(sparkleRef.current);
  }, []);

  const won = matched.size === deck.length;
  const stars = starsForMoves(moves, PAIR_EMOTIONS.length);
  const matchedEmotions = new Set([...matched].map(i => deck[i].emotion));

  const flip = (i) => {
    if (flipped.length === 2 || flipped.includes(i) || matched.has(i)) return;
    const next = [...flipped, i];
    setFlipped(next);

    if (next.length === 2) {
      setMoves(m => m + 1);
      const [a, b] = next;
      if (deck[a].emotion === deck[b].emotion) {
        setMatched(prev => new Set(prev).add(a).add(b));
        setFlipped([]);
        setJustMatched([a, b]);
        sparkleRef.current = setTimeout(() => setJustMatched([]), 700);
      } else {
        timeoutRef.current = setTimeout(() => setFlipped([]), 700);
      }
    }
  };

  const reset = () => {
    clearTimeout(timeoutRef.current);
    clearTimeout(sparkleRef.current);
    setDeck(shuffledDeck());
    setFlipped([]);
    setMatched(new Set());
    setJustMatched([]);
    setMoves(0);
    setRound(r => r + 1);
  };

  return (
    <div className="gm-memory">
      <div className="gm-memory-scene">
        <span className="gm-mm-star gm-mm-star--1">✦</span>
        <span className="gm-mm-star gm-mm-star--2">✦</span>
        <span className="gm-mm-star gm-mm-star--3">✧</span>
        <span className="gm-mm-star gm-mm-star--4">✦</span>
        <span className="gm-mm-cloud gm-mm-cloud--1" />
        <span className="gm-mm-cloud gm-mm-cloud--2" />

        <div className="gm-mm-layout">
          <aside className="gm-mm-panel">
            <span className="gm-mm-round-badge">Round {round}</span>

            <div className="gm-mm-stars">
              {[0, 1, 2].map(i => (
                <span key={i} className={`gm-mm-star-icon ${i < stars ? "gm-mm-star-icon--lit" : ""}`}>★</span>
              ))}
            </div>

            <ul className="gm-mm-checklist">
              {PAIR_EMOTIONS.map(emotion => (
                <li key={emotion} className={`gm-mm-check-item ${matchedEmotions.has(emotion) ? "gm-mm-check-item--done" : ""}`}>
                  <span className="gm-mm-check-face">{renderMoodFace(emotion, 28)}</span>
                  <span className="gm-mm-check-name">{emotion}</span>
                  {matchedEmotions.has(emotion) && <span className="gm-mm-check-mark">✓</span>}
                </li>
              ))}
            </ul>

            <div className="gm-mm-score">
              <span className="gm-mm-score-label">Moves</span>
              <span className="gm-mm-score-value">{moves}</span>
            </div>

            <button className="gm-mm-icon-btn" onClick={reset} title="Shuffle a new round" aria-label="New round">↻</button>
          </aside>

          <div className="gm-mm-board">
            <p className="gm-game-sub">
              {won ? `🎉 Matched every pair in ${moves} moves!` : "Flip two cards at a time to find the matching feelings."}
            </p>
            <div className="gm-memory-grid">
              {deck.map((card, i) => {
                const isUp = flipped.includes(i) || matched.has(i);
                const isMatched = matched.has(i);
                const sparkling = justMatched.includes(i);
                return (
                  <button
                    key={card.key}
                    className={`gm-memory-card ${isUp ? "gm-memory-card--up" : ""} ${isMatched ? "gm-memory-card--matched" : ""} ${sparkling ? "gm-memory-card--sparkle" : ""}`}
                    onClick={() => flip(i)}
                    aria-label={isUp ? card.emotion : "hidden card"}
                  >
                    <span className="gm-memory-card-inner">
                      <span className="gm-memory-card-face gm-memory-card-back">
                        <span className="gm-memory-card-back-icon">❀</span>
                      </span>
                      <span className="gm-memory-card-face gm-memory-card-front">
                        <span className="gm-memory-card-blush" />
                        {renderMoodFace(card.emotion, 46)}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
