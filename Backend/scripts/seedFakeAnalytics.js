// One-off script: seeds ~90 days of realistic fake chat history for a single
// user so the analytics dashboard has enough data to preview fully populated.
// Fake sessions are tagged domain='seed-demo' so they can be identified and
// wiped separately from real chat history. Run with: node scripts/seedFakeAnalytics.js
import { randomUUID } from "crypto";
import db from "../db.js";

const UID = "FZGavcnqUeRdJZDR7JfGAMfelUh2";

const EMOTION_WEIGHTS = { joy: 30, neutral: 28, surprise: 10, sadness: 14, fear: 8, anger: 6, disgust: 4 };

const TITLES = [
  "Feeling anxious about work", "A calmer morning today", "Working through frustration",
  "Small wins this week", "Trouble sleeping again", "Grateful for good news",
  "Venting about a rough day", "Excited about the weekend", "Overthinking a conversation",
  "Just wanted to check in", "Stressed about deadlines", "Proud of a small step forward",
  "Missing an old friend", "Nervous before a big day", "Content and relaxed tonight",
  "Trying to stay motivated", "A tough conversation today", "Celebrating a good grade",
];

function pickWeighted() {
  const total = Object.values(EMOTION_WEIGHTS).reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (const [emotion, weight] of Object.entries(EMOTION_WEIGHTS)) {
    if (r < weight) return emotion;
    r -= weight;
  }
  return "neutral";
}

function clearOldSeed() {
  const ids = db.prepare("SELECT id FROM sessions WHERE user_id = ? AND domain = 'seed-demo'").all(UID).map(r => r.id);
  const delEvents = db.prepare("DELETE FROM session_events WHERE session_id = ?");
  const delSession = db.prepare("DELETE FROM sessions WHERE id = ?");
  ids.forEach(id => { delEvents.run(id); delSession.run(id); });
  console.log(`Cleared ${ids.length} old seed sessions`);
}

function seed() {
  const insertSession = db.prepare(`
    INSERT INTO sessions (id, user_id, model, domain, title, message_count, emotion_counts, started_at, last_active_at, ended_at)
    VALUES (?, ?, ?, 'seed-demo', ?, ?, ?, ?, ?, ?)
  `);
  const insertEvent = db.prepare(`
    INSERT INTO session_events (session_id, user_text, bot_text, emotion, scores, model, domain, timestamp)
    VALUES (?, ?, ?, ?, ?, ?, 'seed-demo', ?)
  `);

  const run = db.transaction(() => {
    clearOldSeed();
    const today = new Date();

    for (let dayOffset = 89; dayOffset >= 0; dayOffset--) {
      if (Math.random() > 0.68) continue; // organic gaps, not every day active

      const sessionsToday = Math.random() < 0.25 ? 2 : 1;
      for (let s = 0; s < sessionsToday; s++) {
        const day = new Date(today);
        day.setDate(day.getDate() - dayOffset);
        // cluster mostly evenings, smaller morning bump
        const hour = Math.random() < 0.65 ? 19 + Math.floor(Math.random() * 5) : 8 + Math.floor(Math.random() * 3);
        day.setHours(hour, Math.floor(Math.random() * 60), 0, 0);

        const messageCount = 2 + Math.floor(Math.random() * 6);
        const sessionId = randomUUID();
        const title = TITLES[Math.floor(Math.random() * TITLES.length)];
        const emotionCounts = {};
        let cursor = new Date(day);

        for (let m = 0; m < messageCount; m++) {
          const emotion = pickWeighted();
          emotionCounts[emotion] = (emotionCounts[emotion] || 0) + 1;
          cursor = new Date(cursor.getTime() + (1 + Math.random() * 3) * 60000);
          insertEvent.run(sessionId, "(demo message)", "(demo reply)", emotion, null, "gemini", cursor.toISOString());
        }

        insertSession.run(
          sessionId, UID, "gemini", title, messageCount,
          JSON.stringify(emotionCounts), day.toISOString(), cursor.toISOString(), cursor.toISOString()
        );
      }
    }
  });

  run();
  console.log("Seeded fake analytics data for", UID);
}

seed();
