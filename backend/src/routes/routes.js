import { Router } from 'express'
import { getDatabase, saveDatabase } from '../utils/database.js'
import { generateRoute } from '../services/routeGenerator.js'
import { generateGPX } from '../services/gpxExporter.js'
import { findExistingRoutes } from '../services/existingRoutesService.js'

// Router for route-related endpoints
const router = Router()

// Search for existing cycling routes in area
router.post('/search', async (req, res, next) => {
  try {
    const { startLat, startLng, distance } = req.body

    console.log(`\n🔍 Searching existing routes: ${distance}km near (${startLat}, ${startLng})`)

    if (!startLat || !startLng) {
      return res.status(400).json({
        error: true,
        message: 'Coordinate di partenza richieste'
      })
    }

    const routes = await findExistingRoutes(startLat, startLng, distance || 40)

    console.log(`✓ Found ${routes.length} existing routes\n`)
    res.json({ routes })
  } catch (error) {
    console.error('✗ Route search failed:', error.message)
    next(error)
  }
})

// Generate a new route
router.post('/generate', async (req, res, next) => {
  try {
    const { startLat, startLng, distance, elevation, departureDate, options } = req.body

    console.log(`\n🚴 Route generation request: ${distance}km, ${elevation}m elevation`)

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

    console.log(`✓ Route generated successfully with ${route.route.coordinates.length} points\n`)
    res.json(route)
  } catch (error) {
    console.error('✗ Route generation failed:', error.message)
    next(error)
  }
})

// Recalculate route through waypoints
router.post('/recalculate', async (req, res, next) => {
  try {
    const { startLat, startLng, waypoints, departureDate, options } = req.body

    if (!startLat || !startLng) {
      return res.status(400).json({
        error: true,
        message: 'Coordinate di partenza richieste'
      })
    }

    if (!waypoints || !Array.isArray(waypoints)) {
      return res.status(400).json({
        error: true,
        message: 'Waypoints richiesti'
      })
    }

    const route = await generateRoute({
      startLat,
      startLng,
      waypoints: waypoints,
      departureDate: departureDate || new Date().toISOString(),
      options: options || {},
      recalculate: true
    })

    res.json(route)
  } catch (error) {
    next(error)
  }
})

// Get all saved routes
router.get('/saved', async (req, res, next) => {
  try {
    const db = await getDatabase()
    const result = db.exec(`
      SELECT id, name, start_address, distance_km, elevation_m, notes, created_at, updated_at
      FROM saved_routes
      ORDER BY created_at DESC
    `)

    const routes = result.length > 0 ? result[0].values.map(row => ({
      id: row[0],
      name: row[1],
      startAddress: row[2],
      distance: row[3],
      elevation: row[4],
      notes: row[5],
      createdAt: row[6],
      updatedAt: row[7]
    })) : []

    res.json(routes)
  } catch (error) {
    next(error)
  }
})

// Save a new route
router.post('/save', async (req, res, next) => {
  try {
    const { name, startAddress, distance, elevation, routeData, notes } = req.body

    if (!name) {
      return res.status(400).json({
        error: true,
        message: 'Nome del percorso richiesto'
      })
    }

    const db = await getDatabase()
    db.run(`
      INSERT INTO saved_routes (name, start_address, distance_km, elevation_m, route_data, notes)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [name, startAddress || '', distance || 0, elevation || 0, JSON.stringify(routeData || {}), notes || ''])

    const result = db.exec('SELECT last_insert_rowid() as id')
    const id = result.length > 0 ? result[0].values[0][0] : 0

    saveDatabase()

    res.status(201).json({
      id,
      message: 'Percorso salvato con successo'
    })
  } catch (error) {
    next(error)
  }
})

// Get a specific route by ID
router.get('/:id', async (req, res, next) => {
  try {
    const db = await getDatabase()
    const result = db.exec(`
      SELECT * FROM saved_routes WHERE id = ?
    `, [parseInt(req.params.id)])

    if (result.length === 0 || result[0].values.length === 0) {
      return res.status(404).json({
        error: true,
        message: 'Percorso non trovato'
      })
    }

    const row = result[0].values[0]
    const columns = result[0].columns

    // Build object from columns and values
    const route = {}
    columns.forEach((col, i) => {
      route[col] = row[i]
    })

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
router.put('/:id', async (req, res, next) => {
  try {
    const { name, notes, routeData } = req.body
    const db = await getDatabase()

    const existing = db.exec('SELECT id FROM saved_routes WHERE id = ?', [parseInt(req.params.id)])
    if (existing.length === 0 || existing[0].values.length === 0) {
      return res.status(404).json({
        error: true,
        message: 'Percorso non trovato'
      })
    }

    // Update the route with provided values
    if (name !== undefined) {
      db.run('UPDATE saved_routes SET name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [name, parseInt(req.params.id)])
    }
    if (notes !== undefined) {
      db.run('UPDATE saved_routes SET notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [notes, parseInt(req.params.id)])
    }
    if (routeData !== undefined) {
      db.run('UPDATE saved_routes SET route_data = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [JSON.stringify(routeData), parseInt(req.params.id)])
    }

    saveDatabase()

    res.json({ message: 'Percorso aggiornato con successo' })
  } catch (error) {
    next(error)
  }
})

// Delete a route
router.delete('/:id', async (req, res, next) => {
  try {
    const db = await getDatabase()

    // Check if exists first
    const existing = db.exec('SELECT id FROM saved_routes WHERE id = ?', [parseInt(req.params.id)])
    if (existing.length === 0 || existing[0].values.length === 0) {
      return res.status(404).json({
        error: true,
        message: 'Percorso non trovato'
      })
    }

    db.run('DELETE FROM saved_routes WHERE id = ?', [parseInt(req.params.id)])
    saveDatabase()

    res.json({ message: 'Percorso eliminato con successo' })
  } catch (error) {
    next(error)
  }
})

// Export route as GPX
router.get('/:id/gpx', async (req, res, next) => {
  try {
    const db = await getDatabase()
    const result = db.exec(`
      SELECT * FROM saved_routes WHERE id = ?
    `, [parseInt(req.params.id)])

    if (result.length === 0 || result[0].values.length === 0) {
      return res.status(404).json({
        error: true,
        message: 'Percorso non trovato'
      })
    }

    const row = result[0].values[0]
    const columns = result[0].columns

    // Build object from columns and values
    const route = {}
    columns.forEach((col, i) => {
      route[col] = row[i]
    })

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
