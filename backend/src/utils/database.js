import initSqlJs from 'sql.js'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const DB_PATH = process.env.DATABASE_PATH || path.join(__dirname, '../../data/bike_manager.db')

let db = null
let SQL = null

async function initSQL() {
  if (!SQL) {
    SQL = await initSqlJs()
  }
  return SQL
}

export async function getDatabase() {
  if (!db) {
    const SqlJs = await initSQL()

    // Ensure data directory exists
    const dataDir = path.dirname(DB_PATH)
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true })
    }

    // Load existing database or create new one
    if (fs.existsSync(DB_PATH)) {
      const fileBuffer = fs.readFileSync(DB_PATH)
      db = new SqlJs.Database(fileBuffer)
    } else {
      db = new SqlJs.Database()
    }
  }
  return db
}

export function saveDatabase() {
  if (db) {
    const data = db.export()
    const buffer = Buffer.from(data)
    fs.writeFileSync(DB_PATH, buffer)
  }
}

export async function initDatabase() {
  const database = await getDatabase()

  // Create saved_routes table
  database.run(`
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
  database.run(`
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
  const result = database.exec('SELECT COUNT(*) as count FROM user_preferences')
  const count = result.length > 0 ? result[0].values[0][0] : 0
  if (count === 0) {
    database.run(`
      INSERT INTO user_preferences (theme, default_distance, default_elevation)
      VALUES ('light', 40, 100)
    `)
  }

  saveDatabase()
  console.log('Database initialized successfully')
}

export function closeDatabase() {
  if (db) {
    saveDatabase()
    db.close()
    db = null
  }
}
