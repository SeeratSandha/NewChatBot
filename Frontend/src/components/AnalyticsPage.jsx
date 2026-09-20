// src/components/AnalyticsPage.jsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  AreaChart, Area, LineChart, Line, CartesianGrid,
} from "recharts";
import { getSessionAnalytics } from "../api/session";
import { getProfile } from "../api/user";
import { auth } from "../firebase";
import { renderMoodFace } from "./moodFaces";
import MoodCalendar from "./MoodCalendar";
import BreatheExercise from "./BreatheExercise";
import ProfileMenu from "./ProfileMenu";
import "../styles/AnalyticsPage.css";

const VALENCE = { joy: 3, surprise: 1.5, neutral: 0, fear: -1.5, sadness: -2, disgust: -1.5, anger: -3 };

const TABS = [
  { id: "insights", label: "Insights" },
  { id: "breathe", label: "Breathe" },
];

const EMOTION_COLORS = {
  joy: "#f6c343", sadness: "#5b8def", anger: "#e5534b", fear: "#8e44ad",
  neutral: "#9aa5b1", surprise: "#2ecc71", disgust: "#16a085",
};
const emotionColor = (e, i) => EMOTION_COLORS[e] || `hsl(${(i * 67) % 360}, 60%, 55%)`;

const POSITIVE = ["joy", "surprise"];
const NEGATIVE = ["sadness", "anger", "fear", "disgust"];

const RANGES = [
  { label: "Week", days: 7 },
  { label: "Month", days: 30 },
  { label: "3 Months", days: 90 },
];

/* ── Custom tooltip ── */
const PeachTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="an-tooltip">
      <p className="an-tooltip-label">{label}</p>
      {payload.map(p => (
        <p key={p.name} style={{ color: p.color, margin: "2px 0", fontSize: 13 }}>
          {p.name}: <strong>{p.value}</strong>
        </p>
      ))}
    </div>
  );
};

/* ── mood-face dot marker for the wave chart ── */
const MoodDot = (props) => {
  const { cx, cy, payload } = props;
  if (cx == null || cy == null) return null;
  return (
    <g transform={`translate(${cx - 12}, ${cy - 12})`}>
      {renderMoodFace(payload.dominant, 24)}
    </g>
  );
};

const MoodTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  const { dominant } = payload[0].payload;
  return (
    <div className="an-tooltip">
      <p className="an-tooltip-label">{label}</p>
      <p style={{ margin: "2px 0", fontSize: 13, textTransform: "capitalize" }}>{dominant}</p>
    </div>
  );
};

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
};

export default function AnalyticsPage() {
  const navigate = useNavigate();
  const [range, setRange] = useState(30);
  const [sessionData, setSessionData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("insights");
  const [profileName, setProfileName] = useState(null);

  useEffect(() => {
    getProfile().then(data => setProfileName(data?.displayName || null));
  }, []);

  useEffect(() => {
    setLoading(true);
    getSessionAnalytics(range)
      .then(data => setSessionData(data))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [range]);

  const displayName = profileName || auth.currentUser?.email?.split("@")[0] || "there";

  const emotionTotals = sessionData?.emotionKeys?.length
    ? sessionData.emotionKeys.map(key => ({
        key,
        total: sessionData.emotionTrend.reduce((s, r) => s + (r[key] || 0), 0),
      })).sort((a, b) => b.total - a.total)
    : [];

  const totalEmotionCount = emotionTotals.reduce((s, e) => s + e.total, 0);

  // The 3-month range has too many daily points to read as a wave — bucket
  // those into weeks so the chart stays a clean shape instead of noise.
  const weekKey = (dateStr) => {
    const d = new Date(dateStr);
    const day = d.getUTCDay();
    const monday = new Date(d);
    monday.setUTCDate(d.getUTCDate() + ((day === 0 ? -6 : 1) - day));
    return monday.toISOString().slice(0, 10);
  };

  const moodTrendSource = (() => {
    const daily = sessionData?.emotionTrend || [];
    if (range < 90) return daily;
    const keys = sessionData?.emotionKeys || [];
    const byWeek = new Map();
    daily.forEach(row => {
      const key = weekKey(row.date);
      if (!byWeek.has(key)) {
        const base = { date: key };
        keys.forEach(k => { base[k] = 0; });
        byWeek.set(key, base);
      }
      const bucket = byWeek.get(key);
      keys.forEach(k => { bucket[k] += row[k] || 0; });
    });
    return [...byWeek.values()].sort((a, b) => a.date.localeCompare(b.date));
  })();

  const moodWaveData = moodTrendSource.map(row => {
    let total = 0, weighted = 0, dominant = "neutral", dominantCount = -1;
    (sessionData.emotionKeys || []).forEach(key => {
      const count = row[key] || 0;
      total += count;
      weighted += count * (VALENCE[key] ?? 0);
      if (count > dominantCount) { dominantCount = count; dominant = key; }
    });
    return { date: row.date, score: total ? weighted / total : 0, dominant };
  });

  const balance = (() => {
    const pos = emotionTotals.filter(e => POSITIVE.includes(e.key)).reduce((s, e) => s + e.total, 0);
    const neg = emotionTotals.filter(e => NEGATIVE.includes(e.key)).reduce((s, e) => s + e.total, 0);
    const neu = Math.max(0, totalEmotionCount - pos - neg);
    const total = Math.max(1, pos + neg + neu);
    return {
      positivePct: Math.round((pos / total) * 100),
      neutralPct: Math.round((neu / total) * 100),
      negativePct: Math.round((neg / total) * 100),
    };
  })();

  /* ── loading / empty / error states ── */
  if (loading) return (
    <div className="an-page an-center">
      <div className="an-spinner" />
      <p className="an-loading-text">Loading your session insights...</p>
    </div>
  );

  if (error) return (
    <div className="an-page an-center">
      <h2 className="an-empty-title">Couldn't load analytics</h2>
      <p className="an-empty-sub">{error}</p>
    </div>
  );

  if (!sessionData || sessionData.totalSessions === 0) return (
    <div className="an-page an-center">
      <div className="an-empty-blob" />
      <h2 className="an-empty-title">No data yet</h2>
      <p className="an-empty-sub">Start chatting to generate your session insights.</p>
      <button className="an-go-btn" onClick={() => navigate("/chat")}>
        Start Chatting
      </button>
    </div>
  );

  return (
    <div className="an-page">
      {/* ── NAV ── */}
      <header className="an-nav">
        <span className="an-nav-logo">Nexi</span>
        <div className="an-nav-links">
          <button className="an-nav-link" onClick={() => navigate("/chat")}>Chat</button>
          <button className="an-nav-link an-nav-link--active">Analytics</button>
          <button className="an-nav-link" onClick={() => navigate("/games")}>Games</button>
        </div>
        <ProfileMenu onLogout={() => auth.signOut().then(() => navigate("/login"))} />
      </header>

      <div className="an-container">

        {/* ── GREETING HEADER ── */}
        <div className="an-page-header">
          <div className="an-page-header-text">
            <h1 className="an-page-title">{greeting()}, <span className="an-accent" style={{ textTransform: "capitalize" }}>{displayName}</span></h1>
            <p className="an-page-sub">Here's how your conversations with Nexi have been going.</p>
          </div>
        </div>

        {/* ── TOP TABS ── */}
        <div className="an-top-tabs">
          {TABS.map(t => (
            <button
              key={t.id}
              className={`an-top-tab ${activeTab === t.id ? "an-top-tab--active" : ""}`}
              onClick={() => setActiveTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {activeTab === "breathe" ? (
          <BreatheExercise />
        ) : (
        <>

        {/* ── DASHBOARD GRID ── */}
        <div className="an-dashboard-grid">

          {/* Mood wave — smooth valence line with mood-face markers */}
          {moodWaveData.length > 0 && (
            <div className="an-card an-card--wide">
              <h2 className="an-chart-title">Mood Analysis</h2>
              <p className="an-chart-sub">
                {range === 90 ? "Weekly summary — the shape of your emotional tone over time" : "The shape of your emotional tone over time"}
              </p>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={moodWaveData} margin={{ top: 20, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="#f0eded" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontFamily: "DM Sans", fontSize: 11, fill: "#999" }}
                    axisLine={{ stroke: "#e2ddd3" }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[-3.5, 3.5]}
                    ticks={[-3, 0, 3]}
                    tickFormatter={v => (v > 0 ? "Positive" : v < 0 ? "Difficult" : "Neutral")}
                    tick={{ fontFamily: "DM Sans", fontSize: 11, fill: "#999" }}
                    axisLine={{ stroke: "#e2ddd3" }}
                    tickLine={false}
                    width={72}
                  />
                  <Tooltip content={<MoodTooltip />} />
                  <Line type="natural" dataKey="score" stroke="#7A8D76" strokeWidth={3} dot={<MoodDot />} activeDot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Mood calendar — real, navigable month grid with a face per day */}
          <div className="an-card an-card--wide">
            <MoodCalendar />
          </div>

          {/* Sessions chart with range tabs */}
          <div className="an-card an-card--wide">
            <div className="an-card-header">
              <div>
                <h2 className="an-chart-title">Sessions</h2>
                <p className="an-chart-sub">Track how often you're chatting</p>
              </div>
              <div className="an-range-tabs">
                {RANGES.map(r => (
                  <button
                    key={r.days}
                    className={`an-range-tab ${range === r.days ? "an-range-tab--active" : ""}`}
                    onClick={() => setRange(r.days)}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={sessionData.daily}>
                <XAxis dataKey="date" tick={{ fontFamily: "DM Sans", fontSize: 11, fill: "#bbb" }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontFamily: "DM Sans", fontSize: 12, fill: "#bbb" }} axisLine={false} tickLine={false} />
                <Tooltip content={<PeachTooltip />} />
                <Area type="monotone" dataKey="sessions" name="Sessions" stroke="#7A8D76" fill="#7A8D7633" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Emotional balance */}
          <div className="an-card">
            <h2 className="an-chart-title">Emotional Balance</h2>
            <p className="an-chart-sub">Positive vs. difficult moments in your chats</p>
            <div className="an-balance-bar">
              <div className="an-balance-seg an-balance-seg--pos" style={{ width: `${balance.positivePct}%` }} />
              <div className="an-balance-seg an-balance-seg--neu" style={{ width: `${balance.neutralPct}%` }} />
              <div className="an-balance-seg an-balance-seg--neg" style={{ width: `${balance.negativePct}%` }} />
            </div>
            <div className="an-balance-legend">
              <span><i className="an-dot an-dot--pos" />Positive {balance.positivePct}%</span>
              <span><i className="an-dot an-dot--neu" />Neutral {balance.neutralPct}%</span>
              <span><i className="an-dot an-dot--neg" />Difficult {balance.negativePct}%</span>
            </div>
          </div>

          {/* Emotion trend */}
          {sessionData.emotionKeys.length > 0 && (
            <div className="an-card an-card--wide">
              <h2 className="an-chart-title">Emotion Trend</h2>
              <p className="an-chart-sub">How your tone has shifted over time</p>
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={sessionData.emotionTrend}>
                  <XAxis dataKey="date" tick={{ fontFamily: "DM Sans", fontSize: 11, fill: "#bbb" }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontFamily: "DM Sans", fontSize: 12, fill: "#bbb" }} axisLine={false} tickLine={false} />
                  <Tooltip content={<PeachTooltip />} />
                  {sessionData.emotionKeys.map((key, i) => (
                    <Area
                      key={key}
                      type="monotone"
                      dataKey={key}
                      stackId="emotions"
                      name={key.charAt(0).toUpperCase() + key.slice(1)}
                      stroke={emotionColor(key, i)}
                      fill={emotionColor(key, i)}
                      fillOpacity={0.5}
                    />
                  ))}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Top emotions list */}
          {emotionTotals.length > 0 && (
            <div className="an-card">
              <h2 className="an-chart-title">Top Emotions</h2>
              <p className="an-chart-sub">Share of messages by feeling</p>
              <div className="an-emotion-list">
                {emotionTotals.slice(0, 5).map((e, i) => {
                  const pct = totalEmotionCount ? Math.round((e.total / totalEmotionCount) * 100) : 0;
                  return (
                    <div key={e.key} className="an-emotion-row">
                      <span className="an-emotion-name">{e.key}</span>
                      <div className="an-emotion-bar-bg">
                        <div className="an-emotion-bar-fill" style={{ width: `${pct}%`, background: emotionColor(e.key, i) }} />
                      </div>
                      <span className="an-emotion-pct">{pct}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Active hours */}
          <div className="an-card an-card--wide">
            <h2 className="an-chart-title">Active Hours</h2>
            <p className="an-chart-sub">When you tend to chat during the day</p>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={sessionData.activeHours}>
                <XAxis dataKey="hour" tickFormatter={h => `${h}:00`} tick={{ fontFamily: "DM Sans", fontSize: 11, fill: "#bbb" }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontFamily: "DM Sans", fontSize: 12, fill: "#bbb" }} axisLine={false} tickLine={false} />
                <Tooltip content={<PeachTooltip />} />
                <Bar dataKey="sessions" name="Sessions" fill="#7A8D76" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

        </div>
        </>
        )}
      </div>
    </div>
  );
}
