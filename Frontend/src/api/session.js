// src/api/session.js
// Talks to the backend session-tracking + analytics endpoints.
import { auth } from "../firebase";

const BASE_URL = "http://localhost:5003";

export async function authedFetch(path, options = {}) {
  const user = auth.currentUser;
  if (!user) return null;
  const token = await user.getIdToken();
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });
  if (!res.ok) throw new Error(`Request to ${path} failed: ${res.status}`);
  return res.json();
}

export async function startSession(model, domain) {
  try {
    const data = await authedFetch("/api/sessions/start", {
      method: "POST",
      body: JSON.stringify({ model, domain }),
    });
    return data?.sessionId || null;
  } catch (err) {
    console.error("startSession failed:", err.message);
    return null;
  }
}

export async function logSessionEvent(sessionId, { userText, botText, emotion, scores, model, domain, title, svmLabel, svmScore, engine, pipeline }) {
  if (!sessionId) return;
  try {
    await authedFetch(`/api/sessions/${sessionId}/event`, {
      method: "POST",
      body: JSON.stringify({ userText, botText, emotion, scores, model, domain, title, svmLabel, svmScore, engine, pipeline }),
    });
  } catch (err) {
    console.error("logSessionEvent failed:", err.message);
  }
}

export async function listSessions() {
  try {
    const data = await authedFetch("/api/sessions");
    return data?.sessions || [];
  } catch (err) {
    console.error("listSessions failed:", err.message);
    return [];
  }
}

export async function getSessionMessages(sessionId) {
  try {
    return await authedFetch(`/api/sessions/${sessionId}/messages`);
  } catch (err) {
    console.error("getSessionMessages failed:", err.message);
    return null;
  }
}

export async function endSession(sessionId) {
  if (!sessionId) return;
  try {
    await authedFetch(`/api/sessions/${sessionId}/end`, { method: "POST" });
  } catch (err) {
    console.error("endSession failed:", err.message);
  }
}

// Renames a session and/or sets its label/color/sticker — pass only the fields you want to change.
export async function updateSession(sessionId, { title, label, labelColor, sticker } = {}) {
  if (!sessionId) return false;
  try {
    await authedFetch(`/api/sessions/${sessionId}`, {
      method: "PATCH",
      body: JSON.stringify({ title, label, labelColor, sticker }),
    });
    return true;
  } catch (err) {
    console.error("updateSession failed:", err.message);
    return false;
  }
}

export async function deleteSession(sessionId) {
  if (!sessionId) return false;
  try {
    await authedFetch(`/api/sessions/${sessionId}`, { method: "DELETE" });
    return true;
  } catch (err) {
    console.error("deleteSession failed:", err.message);
    return false;
  }
}

export async function getSessionAnalytics(days = 30) {
  return authedFetch(`/api/analytics/sessions?days=${days}`);
}

export async function getMoodCalendar(year, month) {
  return authedFetch(`/api/analytics/calendar?year=${year}&month=${month}`);
}
