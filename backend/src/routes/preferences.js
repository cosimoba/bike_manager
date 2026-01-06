import { Router } from 'express'
import { getDatabase } from '../utils/database.js'

const router = Router()

// Get user preferences
router.get('/', (req, res, next) => {
  try {
    const db = getDatabase()
    const prefs = db.prepare('SELECT * FROM user_preferences LIMIT 1').get()

    if (!prefs) {
      return res.json({
        theme: 'light',
        default_distance: 40,
        default_elevation: 100,
        avoid_traffic: false,
        prefer_scenic: false,
        avoid_narrow: false,
        include_poi: false
      })
    }

    res.json({
      theme: prefs.theme,
      default_distance: prefs.default_distance,
      default_elevation: prefs.default_elevation,
      avoid_traffic: !!prefs.avoid_traffic,
      prefer_scenic: !!prefs.prefer_scenic,
      avoid_narrow: !!prefs.avoid_narrow,
      include_poi: !!prefs.include_poi
    })
  } catch (error) {
    next(error)
  }
})

// Update user preferences
router.put('/', (req, res, next) => {
  try {
    const {
      theme,
      default_distance,
      default_elevation,
      avoid_traffic,
      prefer_scenic,
      avoid_narrow,
      include_poi
    } = req.body

    const db = getDatabase()

    // Check if preferences exist
    const existing = db.prepare('SELECT id FROM user_preferences LIMIT 1').get()

    if (existing) {
      db.prepare(`
        UPDATE user_preferences
        SET theme = COALESCE(?, theme),
            default_distance = COALESCE(?, default_distance),
            default_elevation = COALESCE(?, default_elevation),
            avoid_traffic = COALESCE(?, avoid_traffic),
            prefer_scenic = COALESCE(?, prefer_scenic),
            avoid_narrow = COALESCE(?, avoid_narrow),
            include_poi = COALESCE(?, include_poi),
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(
        theme,
        default_distance,
        default_elevation,
        avoid_traffic !== undefined ? (avoid_traffic ? 1 : 0) : null,
        prefer_scenic !== undefined ? (prefer_scenic ? 1 : 0) : null,
        avoid_narrow !== undefined ? (avoid_narrow ? 1 : 0) : null,
        include_poi !== undefined ? (include_poi ? 1 : 0) : null,
        existing.id
      )
    } else {
      db.prepare(`
        INSERT INTO user_preferences (theme, default_distance, default_elevation, avoid_traffic, prefer_scenic, avoid_narrow, include_poi)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        theme || 'light',
        default_distance || 40,
        default_elevation || 100,
        avoid_traffic ? 1 : 0,
        prefer_scenic ? 1 : 0,
        avoid_narrow ? 1 : 0,
        include_poi ? 1 : 0
      )
    }

    res.json({ message: 'Preferenze salvate con successo' })
  } catch (error) {
    next(error)
  }
})

export default router
