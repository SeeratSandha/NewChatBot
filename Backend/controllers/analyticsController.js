import db from "../db.js";

const dayKey = (d) => d.toISOString().slice(0, 10); // YYYY-MM-DD

// Order matters — used as a tie-break when a day has an even split of emotions.
const EMOTION_RANK = ["joy", "surprise", "neutral", "sadness", "fear", "disgust", "anger"];

// Aggregates this user's sessions into time-series buckets for the analytics charts.
export function getSessionAnalytics(req, res) {
  try {
    const days = Math.min(parseInt(req.query.days, 10) || 30, 90);
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);

    const rows = db.prepare(`
      SELECT * FROM sessions
      WHERE user_id = ? AND started_at >= ?
      ORDER BY started_at ASC
    `).all(req.uid, cutoff.toISOString());

    const dailyMap = new Map(); // date -> { sessions, totalDurationMin, totalMessages }
    const emotionMap = new Map(); // date -> { [emotion]: count }
    const hourCounts = Array.from({ length: 24 }, () => 0);
    const emotionKeys = new Set();

    rows.forEach((s) => {
      const started = new Date(s.started_at);
      const ended = s.ended_at ? new Date(s.ended_at) : new Date(s.last_active_at);
      const durationMin = Math.max(0, (ended - started) / 60000);
      const key = dayKey(started);

      if (!dailyMap.has(key)) dailyMap.set(key, { sessions: 0, totalDurationMin: 0, totalMessages: 0 });
      const bucket = dailyMap.get(key);
      bucket.sessions += 1;
      bucket.totalDurationMin += durationMin;
      bucket.totalMessages += s.message_count || 0;

      if (!emotionMap.has(key)) emotionMap.set(key, {});
      const emoBucket = emotionMap.get(key);
      const emotionCounts = JSON.parse(s.emotion_counts || "{}");
      Object.entries(emotionCounts).forEach(([emotion, count]) => {
        emotionKeys.add(emotion);
        emoBucket[emotion] = (emoBucket[emotion] || 0) + count;
      });

      hourCounts[started.getHours()] += 1;
    });

    const sortedDates = [...dailyMap.keys()].sort();

    const daily = sortedDates.map((date) => {
      const b = dailyMap.get(date);
      return {
        date,
        sessions: b.sessions,
        avgDurationMin: Math.round((b.totalDurationMin / b.sessions) * 10) / 10,
        avgMessages: Math.round((b.totalMessages / b.sessions) * 10) / 10,
      };
    });

    const emotionTrend = sortedDates.map((date) => {
      const row = { date };
      emotionKeys.forEach((emotion) => { row[emotion] = emotionMap.get(date)[emotion] || 0; });
      return row;
    });

    const activeHours = hourCounts.map((sessions, hour) => ({ hour, sessions }));

    return res.json({
      days,
      totalSessions: rows.length,
      daily,
      emotionTrend,
      emotionKeys: [...emotionKeys],
      activeHours,
    });
  } catch (err) {
    console.error("❌ getSessionAnalytics error:", err.message);
    return res.status(500).json({ error: "Could not load session analytics" });
  }
}

// Per-day dominant emotion for one calendar month — powers the mood calendar.
export function getMoodCalendar(req, res) {
  try {
    const now = new Date();
    const year = parseInt(req.query.year, 10) || now.getUTCFullYear();
    const month = parseInt(req.query.month, 10) || now.getUTCMonth() + 1; // 1-12

    const start = new Date(Date.UTC(year, month - 1, 1));
    const end = new Date(Date.UTC(year, month, 1));

    const rows = db.prepare(`
      SELECT e.timestamp, e.emotion
      FROM session_events e
      JOIN sessions s ON s.id = e.session_id
      WHERE s.user_id = ? AND e.timestamp >= ? AND e.timestamp < ?
    `).all(req.uid, start.toISOString(), end.toISOString());

    const dayMap = new Map(); // day of month -> { [emotion]: count }
    rows.forEach((r) => {
      const day = new Date(r.timestamp).getUTCDate();
      if (!dayMap.has(day)) dayMap.set(day, {});
      const bucket = dayMap.get(day);
      bucket[r.emotion] = (bucket[r.emotion] || 0) + 1;
    });

    const days = [...dayMap.entries()].map(([day, counts]) => {
      const [dominant] = Object.entries(counts).sort((a, b) =>
        b[1] - a[1] || EMOTION_RANK.indexOf(a[0]) - EMOTION_RANK.indexOf(b[0])
      )[0];
      const count = Object.values(counts).reduce((s, c) => s + c, 0);
      return { day, emotion: dominant, count };
    });

    return res.json({ year, month, days });
  } catch (err) {
    console.error("❌ getMoodCalendar error:", err.message);
    return res.status(500).json({ error: "Could not load mood calendar" });
  }
}
