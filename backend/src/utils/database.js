import Database from 'better-sqlite3'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const DB_PATH = process.env.DATABASE_PATH || path.join(__dirname, '../../data/bike_manager.db')

let db = null

export function getDatabase() {
  if (!db) {
    // Ensure data directory exists
    const dataDir = path.dirname(DB_PATH)
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true })
    }

    db = new Database(DB_PATH)
    db.pragma('journal_mode = WAL')
  }
  return db
}

export function initDatabase() {
  const database = getDatabase()

  // Create saved_routes table
  database.exec(`
    CREATE TABLE IF NOT EXISTS saved_routes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      start_address TEXT,
      distance_km REAL,
      elevation_m REAL,
      route_data TEXT,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `)

  // Create user_preferences table
  database.exec(`
    CREATE TABLE IF NOT EXISTS user_preferences (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      theme TEXT DEFAULT 'light',
      default_distance REAL DEFAULT 40,
      default_elevation REAL DEFAULT 100,
      avoid_traffic INTEGER DEFAULT 0,
      prefer_scenic INTEGER DEFAULT 0,
      avoid_narrow INTEGER DEFAULT 0,
      include_poi INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `)

  // Insert default preferences if not exists
  const prefs = database.prepare('SELECT COUNT(*) as count FROM user_preferences').get()
  if (prefs.count === 0) {
    database.prepare(`
      INSERT INTO user_preferences (theme, default_distance, default_elevation)
      VALUES ('light', 40, 100)
    `).run()
  }

  console.log('Database initialized successfully')
}

export function closeDatabase() {
  if (db) {
    db.close()
    db = null
  }
}
