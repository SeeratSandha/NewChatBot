import { randomUUID } from "crypto";
import db from "../db.js";

// Starts a new chat session for the authenticated user.
export function startSession(req, res) {
  try {
    const { model = "gemini", domain = "General" } = req.body || {};
    const id = randomUUID();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO sessions (id, user_id, model, domain, title, message_count, emotion_counts, started_at, last_active_at, ended_at)
      VALUES (?, ?, ?, ?, NULL, 0, '{}', ?, ?, NULL)
    `).run(id, req.uid, model, domain, now, now);

    return res.json({ sessionId: id });
  } catch (err) {
    console.error("❌ startSession error:", err.message);
    return res.status(500).json({ error: "Could not start session" });
  }
}

// Logs one chat exchange (both sides of the conversation) against an existing session.
export function logSessionEvent(req, res) {
  try {
    const { id } = req.params;
    const { userText = "", botText = "", emotion = "neutral", scores = null, model, domain, title: aiTitle, svmLabel = null, svmScore = null, engine = null, pipeline = null } = req.body || {};

    const session = db.prepare("SELECT * FROM sessions WHERE id = ?").get(id);
    if (!session || session.user_id !== req.uid) {
      return res.status(404).json({ error: "Session not found" });
    }

    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO session_events (session_id, user_text, bot_text, emotion, scores, model, domain, timestamp, svm_label, svm_score, engine, pipeline)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, userText, botText, emotion, JSON.stringify(scores), model || session.model, domain || session.domain, now, svmLabel, svmScore, engine, pipeline);

    const emotionCounts = JSON.parse(session.emotion_counts || "{}");
    emotionCounts[emotion] = (emotionCounts[emotion] || 0) + 1;

    // First exchange sets the display title — AI-generated summary when available,
    // same idea as ChatGPT/Gemini, falling back to a plain truncation otherwise.
    const title = session.title || aiTitle || (userText ? userText.slice(0, 60) : null);

    db.prepare(`
      UPDATE sessions
      SET message_count = message_count + 1, last_active_at = ?, emotion_counts = ?, title = ?
      WHERE id = ?
    `).run(now, JSON.stringify(emotionCounts), title, id);

    return res.json({ ok: true });
  } catch (err) {
    console.error("❌ logSessionEvent error:", err.message);
    return res.status(500).json({ error: "Could not log session event" });
  }
}

// Lists this user's past sessions, most recent first — powers the ChatGPT/Gemini-style history sidebar.
export function listSessions(req, res) {
  try {
    const rows = db.prepare(`
      SELECT id, title, model, domain, message_count, started_at, label, label_color, sticker
      FROM sessions
      WHERE user_id = ?
      ORDER BY started_at DESC
      LIMIT 50
    `).all(req.uid);

    const sessions = rows.map(s => ({
      id: s.id,
      title: s.title || "New chat",
      model: s.model,
      domain: s.domain,
      messageCount: s.message_count,
      startedAt: s.started_at,
      label: s.label || null,
      labelColor: s.label_color || null,
      sticker: s.sticker || null,
    }));

    return res.json({ sessions });
  } catch (err) {
    console.error("❌ listSessions error:", err.message);
    return res.status(500).json({ error: "Could not list sessions" });
  }
}

// Updates a session's title, label/color, and/or sticker — whatever fields are provided.
export function updateSession(req, res) {
  try {
    const { id } = req.params;
    const session = db.prepare("SELECT * FROM sessions WHERE id = ?").get(id);
    if (!session || session.user_id !== req.uid) {
      return res.status(404).json({ error: "Session not found" });
    }

    const { title, label, labelColor, sticker } = req.body || {};
    const next = {
      title: title !== undefined ? title : session.title,
      label: label !== undefined ? label : session.label,
      label_color: labelColor !== undefined ? labelColor : session.label_color,
      sticker: sticker !== undefined ? sticker : session.sticker,
    };

    db.prepare(`
      UPDATE sessions SET title = ?, label = ?, label_color = ?, sticker = ? WHERE id = ?
    `).run(next.title, next.label, next.label_color, next.sticker, id);

    console.log(`✅ updateSession ${id} by ${req.uid}:`, next);
    return res.json({ ok: true });
  } catch (err) {
    console.error("❌ updateSession error:", err.message);
    return res.status(500).json({ error: "Could not update session" });
  }
}

// Permanently deletes a session and its message history.
export function deleteSession(req, res) {
  try {
    const { id } = req.params;
    const session = db.prepare("SELECT * FROM sessions WHERE id = ?").get(id);
    if (!session || session.user_id !== req.uid) {
      return res.status(404).json({ error: "Session not found" });
    }

    db.prepare("DELETE FROM session_events WHERE session_id = ?").run(id);
    db.prepare("DELETE FROM sessions WHERE id = ?").run(id);

    console.log(`✅ deleteSession ${id} by ${req.uid}`);
    return res.json({ ok: true });
  } catch (err) {
    console.error("❌ deleteSession error:", err.message);
    return res.status(500).json({ error: "Could not delete session" });
  }
}

// Returns the full message history for one session so it can be reopened.
export function getSessionMessages(req, res) {
  try {
    const { id } = req.params;
    const session = db.prepare("SELECT * FROM sessions WHERE id = ?").get(id);
    if (!session || session.user_id !== req.uid) {
      return res.status(404).json({ error: "Session not found" });
    }

    const events = db.prepare("SELECT * FROM session_events WHERE session_id = ? ORDER BY timestamp ASC").all(id);
    const messages = [];
    events.forEach(e => {
      if (e.user_text) messages.push({ from: "you", text: e.user_text });
      if (e.bot_text) messages.push({ from: "bot", text: e.bot_text });
    });

    return res.json({ messages, model: session.model, domain: session.domain });
  } catch (err) {
    console.error("❌ getSessionMessages error:", err.message);
    return res.status(500).json({ error: "Could not load session messages" });
  }
}

// Marks a session as ended (called on logout / tab close / inactivity).
export function endSession(req, res) {
  try {
    const { id } = req.params;
    const session = db.prepare("SELECT * FROM sessions WHERE id = ?").get(id);
    if (!session || session.user_id !== req.uid) {
      return res.status(404).json({ error: "Session not found" });
    }
    db.prepare("UPDATE sessions SET ended_at = ? WHERE id = ?").run(new Date().toISOString(), id);
    return res.json({ ok: true });
  } catch (err) {
    console.error("❌ endSession error:", err.message);
    return res.status(500).json({ error: "Could not end session" });
  }
}
