import { Router } from 'express'
import { getDatabase, saveDatabase } from '../utils/database.js'

const router = Router()

// Get user preferences
router.get('/', async (req, res, next) => {
  try {
    const db = await getDatabase()
    const result = db.exec('SELECT * FROM user_preferences LIMIT 1')

    if (result.length === 0 || result[0].values.length === 0) {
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

    const row = result[0].values[0]
    const columns = result[0].columns

    // Build object from columns and values
    const prefs = {}
    columns.forEach((col, i) => {
      prefs[col] = row[i]
    })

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
router.put('/', async (req, res, next) => {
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

    const db = await getDatabase()

    // Check if preferences exist
    const existing = db.exec('SELECT id FROM user_preferences LIMIT 1')

    if (existing.length > 0 && existing[0].values.length > 0) {
      const id = existing[0].values[0][0]

      // Update each field individually if provided
      if (theme !== undefined) {
        db.run('UPDATE user_preferences SET theme = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [theme, id])
      }
      if (default_distance !== undefined) {
        db.run('UPDATE user_preferences SET default_distance = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [default_distance, id])
      }
      if (default_elevation !== undefined) {
        db.run('UPDATE user_preferences SET default_elevation = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [default_elevation, id])
      }
      if (avoid_traffic !== undefined) {
        db.run('UPDATE user_preferences SET avoid_traffic = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [avoid_traffic ? 1 : 0, id])
      }
      if (prefer_scenic !== undefined) {
        db.run('UPDATE user_preferences SET prefer_scenic = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [prefer_scenic ? 1 : 0, id])
      }
      if (avoid_narrow !== undefined) {
        db.run('UPDATE user_preferences SET avoid_narrow = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [avoid_narrow ? 1 : 0, id])
      }
      if (include_poi !== undefined) {
        db.run('UPDATE user_preferences SET include_poi = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [include_poi ? 1 : 0, id])
      }
    } else {
      db.run(`
        INSERT INTO user_preferences (theme, default_distance, default_elevation, avoid_traffic, prefer_scenic, avoid_narrow, include_poi)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [
        theme || 'light',
        default_distance || 40,
        default_elevation || 100,
        avoid_traffic ? 1 : 0,
        prefer_scenic ? 1 : 0,
        avoid_narrow ? 1 : 0,
        include_poi ? 1 : 0
      ])
    }

    saveDatabase()

    res.json({ message: 'Preferenze salvate con successo' })
  } catch (error) {
    next(error)
  }
})

export default router
