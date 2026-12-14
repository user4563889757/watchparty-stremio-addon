const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');
const { makeRoomId, normalizeGenres } = require('./util');
const { ROOM_TTL_HOURS, MOODS } = require('./config');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'watchparty.db');

function openDb() {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec(`
    CREATE TABLE IF NOT EXISTS rooms (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'movie',
      mood TEXT NOT NULL DEFAULT 'anything',
      max_runtime INTEGER,
      genres TEXT NOT NULL DEFAULT '[]',
      seed INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_rooms_expires ON rooms(expires_at);
  `);
  return db;
}

const db = openDb();

function createRoom(input = {}) {
  const id = makeRoomId();
  const now = new Date();
  const expires = new Date(now.getTime() + ROOM_TTL_HOURS * 3600 * 1000);
  const name = String(input.name || 'Movie Night').trim().slice(0, 60) || 'Movie Night';
  const type = input.type === 'series' ? 'series' : 'movie';
  const mood = MOODS[input.mood] ? input.mood : 'anything';
  const maxRuntime = (input.maxRuntime && input.maxRuntime !== 'any') ? Number(input.maxRuntime) || null : null;
  const genres = normalizeGenres(input.genres);
  const seed = Math.floor(Math.random() * 1e9);
  db.prepare(`INSERT INTO rooms (id,name,type,mood,max_runtime,genres,seed,created_at,expires_at)
    VALUES (?,?,?,?,?,?,?,?,?)`).run(id, name, type, mood, maxRuntime, JSON.stringify(genres), seed, now.toISOString(), expires.toISOString());
  return getRoom(id);
}

function getRoom(id) {
  if (!id || !/^[A-Za-z0-9_-]{4,32}$/.test(id)) return null;
  const row = db.prepare(`SELECT * FROM rooms WHERE id = ?`).get(id);
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare(`DELETE FROM rooms WHERE id = ?`).run(id);
    return null;
  }
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    mood: row.mood,
    maxRuntime: row.max_runtime || null,
    genres: JSON.parse(row.genres || '[]'),
    seed: row.seed,
    createdAt: row.created_at,
    expiresAt: row.expires_at
  };
}

function deleteExpired() {
  db.prepare(`DELETE FROM rooms WHERE expires_at < ?`).run(new Date().toISOString());
}

module.exports = { createRoom, getRoom, deleteExpired };
