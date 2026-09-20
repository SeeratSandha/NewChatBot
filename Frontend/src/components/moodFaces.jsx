// Small flat "mood character" faces — same idea as stickers.jsx, but for
// representing emotions (calendar days, mood graph markers, decorative art).
// Colors reuse the site's existing label palette for visual consistency.

export const MOOD_COLORS = {
  joy: "#F0C36D",
  surprise: "#A8CBA0",
  neutral: "#E4DCC8",
  sadness: "#8CA3C4",
  fear: "#C79FC2",
  disgust: "#8FA688",
  anger: "#E08B72",
};

const FACES = {
  joy: (
    <>
      <path d="M8 13c0 0 1.6 1.8 4 1.8s4-1.8 4-1.8" stroke="#463016" strokeWidth="1.4" strokeLinecap="round" fill="none" />
      <circle cx="8.7" cy="9.5" r="1" fill="#463016" />
      <circle cx="15.3" cy="9.5" r="1" fill="#463016" />
    </>
  ),
  surprise: (
    <>
      <circle cx="12" cy="14" r="2" fill="none" stroke="#2E3B2B" strokeWidth="1.3" />
      <circle cx="8.7" cy="9.5" r="1" fill="#2E3B2B" />
      <circle cx="15.3" cy="9.5" r="1" fill="#2E3B2B" />
    </>
  ),
  neutral: (
    <>
      <path d="M8.5 14h7" stroke="#4A4032" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M7.8 9.6h1.8M14.4 9.6h1.8" stroke="#4A4032" strokeWidth="1.4" strokeLinecap="round" />
    </>
  ),
  sadness: (
    <>
      <path d="M8 15.3c0 0 1.6-1.6 4-1.6s4 1.6 4 1.6" stroke="#2C3745" strokeWidth="1.4" strokeLinecap="round" fill="none" />
      <path d="M7.6 10.2c.6-.5 1.5-.6 2-.2M14.4 10c.5-.4 1.4-.3 2 .2" stroke="#2C3745" strokeWidth="1.2" strokeLinecap="round" fill="none" />
    </>
  ),
  fear: (
    <>
      <path d="M8.5 14.2c1.2-.9 2.3-.9 3.5 0 1.2-.9 2.3-.9 3.5 0" stroke="#3E2C3B" strokeWidth="1.3" strokeLinecap="round" fill="none" />
      <circle cx="8.7" cy="9.3" r="1.2" fill="#3E2C3B" />
      <circle cx="15.3" cy="9.3" r="1.2" fill="#3E2C3B" />
    </>
  ),
  disgust: (
    <>
      <path d="M8.3 14.5c1.6 1 4 1 5.6 0M14 15.5l1 1" stroke="#1E2620" strokeWidth="1.3" strokeLinecap="round" fill="none" />
      <path d="M7.7 9.8h2M14.3 9.2l1.8.9" stroke="#1E2620" strokeWidth="1.3" strokeLinecap="round" />
    </>
  ),
  anger: (
    <>
      <path d="M8.5 15c1.1-1.1 2.4-1.1 3.5-.4 1.1-.7 2.4-.7 3.5.4" stroke="#3E1C10" strokeWidth="1.4" strokeLinecap="round" fill="none" />
      <path d="M7.6 8.8l2.2 1.2M16.4 8.8l-2.2 1.2" stroke="#3E1C10" strokeWidth="1.4" strokeLinecap="round" />
    </>
  ),
};

export function renderMoodFace(emotion, size = 24) {
  const color = MOOD_COLORS[emotion] || MOOD_COLORS.neutral;
  const face = FACES[emotion] || FACES.neutral;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="12" fill={color} />
      {face}
    </svg>
  );
}

export const MOOD_ORDER = ["joy", "surprise", "neutral", "sadness", "fear", "disgust", "anger"];
