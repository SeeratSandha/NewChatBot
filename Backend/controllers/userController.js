import db from "../db.js";

// Returns this user's profile (display name, avatar, theme), or defaults if never set.
export function getProfile(req, res) {
  try {
    const row = db.prepare("SELECT display_name, avatar, theme FROM users WHERE uid = ?").get(req.uid);
    return res.json({
      displayName: row?.display_name || null,
      avatar: row?.avatar || null,
      theme: row?.theme || "default",
    });
  } catch (err) {
    console.error("❌ getProfile error:", err.message);
    return res.status(500).json({ error: "Could not load profile" });
  }
}

// Updates whichever profile fields are provided (display name, avatar, theme).
export function updateProfile(req, res) {
  try {
    const existing = db.prepare("SELECT * FROM users WHERE uid = ?").get(req.uid);
    const { displayName, avatar, theme } = req.body || {};
    const now = new Date().toISOString();

    const next = {
      display_name: displayName !== undefined ? displayName : existing?.display_name ?? null,
      avatar: avatar !== undefined ? avatar : existing?.avatar ?? null,
      theme: theme !== undefined ? theme : existing?.theme ?? "default",
    };

    if (existing) {
      db.prepare("UPDATE users SET display_name = ?, avatar = ?, theme = ?, updated_at = ? WHERE uid = ?")
        .run(next.display_name, next.avatar, next.theme, now, req.uid);
    } else {
      db.prepare("INSERT INTO users (uid, display_name, avatar, theme, updated_at) VALUES (?, ?, ?, ?, ?)")
        .run(req.uid, next.display_name, next.avatar, next.theme, now);
    }

    return res.json({ ok: true });
  } catch (err) {
    console.error("❌ updateProfile error:", err.message);
    return res.status(500).json({ error: "Could not update profile" });
  }
}
