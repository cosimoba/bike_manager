import { Router } from 'express'
import { getDatabase } from '../utils/database.js'
import { generateRoute } from '../services/routeGenerator.js'
import { generateGPX } from '../services/gpxExporter.js'

const router = Router()

// Generate a new route
router.post('/generate', async (req, res, next) => {
  try {
    const { startLat, startLng, distance, elevation, departureDate, options } = req.body

    if (!startLat || !startLng) {
      return res.status(400).json({
        error: true,
        message: 'Coordinate di partenza richieste'
      })
    }

    const route = await generateRoute({
      startLat,
      startLng,
      distance: distance || 40,
      elevation: elevation || 100,
      departureDate: departureDate || new Date().toISOString(),
      options: options || {}
    })

    res.json(route)
  } catch (error) {
    next(error)
  }
})

// Get all saved routes
router.get('/saved', (req, res, next) => {
  try {
    const db = getDatabase()
    const routes = db.prepare(`
      SELECT id, name, start_address, distance_km, elevation_m, notes, created_at, updated_at
      FROM saved_routes
      ORDER BY created_at DESC
    `).all()

    res.json(routes.map(r => ({
      id: r.id,
      name: r.name,
      startAddress: r.start_address,
      distance: r.distance_km,
      elevation: r.elevation_m,
      notes: r.notes,
      createdAt: r.created_at,
      updatedAt: r.updated_at
    })))
  } catch (error) {
    next(error)
  }
})

// Save a new route
router.post('/save', (req, res, next) => {
  try {
    const { name, startAddress, distance, elevation, routeData, notes } = req.body

    if (!name) {
      return res.status(400).json({
        error: true,
        message: 'Nome del percorso richiesto'
      })
    }

    const db = getDatabase()
    const result = db.prepare(`
      INSERT INTO saved_routes (name, start_address, distance_km, elevation_m, route_data, notes)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(name, startAddress || '', distance || 0, elevation || 0, JSON.stringify(routeData || {}), notes || '')

    res.status(201).json({
      id: result.lastInsertRowid,
      message: 'Percorso salvato con successo'
    })
  } catch (error) {
    next(error)
  }
})

// Get a specific route by ID
router.get('/:id', (req, res, next) => {
  try {
    const db = getDatabase()
    const route = db.prepare(`
      SELECT * FROM saved_routes WHERE id = ?
    `).get(req.params.id)

    if (!route) {
      return res.status(404).json({
        error: true,
        message: 'Percorso non trovato'
      })
    }

    res.json({
      id: route.id,
      name: route.name,
      startAddress: route.start_address,
      distance: route.distance_km,
      elevation: route.elevation_m,
      routeData: JSON.parse(route.route_data || '{}'),
      notes: route.notes,
      createdAt: route.created_at,
      updatedAt: route.updated_at
    })
  } catch (error) {
    next(error)
  }
})

// Update a route
router.put('/:id', (req, res, next) => {
  try {
    const { name, notes, routeData } = req.body
    const db = getDatabase()

    const existing = db.prepare('SELECT id FROM saved_routes WHERE id = ?').get(req.params.id)
    if (!existing) {
      return res.status(404).json({
        error: true,
        message: 'Percorso non trovato'
      })
    }

    db.prepare(`
      UPDATE saved_routes
      SET name = COALESCE(?, name),
          notes = COALESCE(?, notes),
          route_data = COALESCE(?, route_data),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(name, notes, routeData ? JSON.stringify(routeData) : null, req.params.id)

    res.json({ message: 'Percorso aggiornato con successo' })
  } catch (error) {
    next(error)
  }
})

// Delete a route
router.delete('/:id', (req, res, next) => {
  try {
    const db = getDatabase()
    const result = db.prepare('DELETE FROM saved_routes WHERE id = ?').run(req.params.id)

    if (result.changes === 0) {
      return res.status(404).json({
        error: true,
        message: 'Percorso non trovato'
      })
    }

    res.json({ message: 'Percorso eliminato con successo' })
  } catch (error) {
    next(error)
  }
})

// Export route as GPX
router.get('/:id/gpx', (req, res, next) => {
  try {
    const db = getDatabase()
    const route = db.prepare(`
      SELECT * FROM saved_routes WHERE id = ?
    `).get(req.params.id)

    if (!route) {
      return res.status(404).json({
        error: true,
        message: 'Percorso non trovato'
      })
    }

    const routeData = JSON.parse(route.route_data || '{}')
    const gpx = generateGPX({
      name: route.name,
      coordinates: routeData.coordinates || []
    })

    res.set('Content-Type', 'application/gpx+xml')
    res.set('Content-Disposition', `attachment; filename="${route.name.replace(/[^a-zA-Z0-9]/g, '_')}.gpx"`)
    res.send(gpx)
  } catch (error) {
    next(error)
  }
})

export default router
