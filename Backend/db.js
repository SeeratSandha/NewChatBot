import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, "data");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);

const db = new Database(path.join(dataDir, "nexi.db"));
db.pragma("journal_mode = WAL");

db.exec(`
  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    model TEXT,
    domain TEXT,
    title TEXT,
    message_count INTEGER NOT NULL DEFAULT 0,
    emotion_counts TEXT NOT NULL DEFAULT '{}',
    started_at TEXT NOT NULL,
    last_active_at TEXT NOT NULL,
    ended_at TEXT
  );

  CREATE TABLE IF NOT EXISTS session_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    user_text TEXT,
    bot_text TEXT,
    emotion TEXT,
    scores TEXT,
    model TEXT,
    domain TEXT,
    timestamp TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
  CREATE INDEX IF NOT EXISTS idx_events_session ON session_events(session_id);

  CREATE TABLE IF NOT EXISTS users (
    uid TEXT PRIMARY KEY,
    display_name TEXT,
    avatar TEXT,
    theme TEXT DEFAULT 'default',
    updated_at TEXT
  );
`);

// Lightweight migration: add label/sticker columns for existing databases
// created before this feature existed (SQLite has no "ADD COLUMN IF NOT EXISTS").
const sessionColumns = db.prepare("PRAGMA table_info(sessions)").all().map(c => c.name);
const addColumn = (name, def) => {
  if (!sessionColumns.includes(name)) db.exec(`ALTER TABLE sessions ADD COLUMN ${name} ${def}`);
};
addColumn("label", "TEXT");
addColumn("label_color", "TEXT");
addColumn("sticker", "TEXT");

// SVM + engine columns on each message, so response analysis can use real data.
const eventColumns = db.prepare("PRAGMA table_info(session_events)").all().map(c => c.name);
const addEventColumn = (name, def) => {
  if (!eventColumns.includes(name)) db.exec(`ALTER TABLE session_events ADD COLUMN ${name} ${def}`);
};
addEventColumn("svm_label", "TEXT");
addEventColumn("svm_score", "REAL");
addEventColumn("engine", "TEXT");
addEventColumn("pipeline", "TEXT");

export default db;
