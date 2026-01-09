import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'

import routesRouter from './routes/routes.js'
import weatherRouter from './routes/weather.js'
import geocodeRouter from './routes/geocode.js'
import preferencesRouter from './routes/preferences.js'
import { initDatabase } from './utils/database.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Load environment variables from parent directory
dotenv.config({ path: path.join(__dirname, '../../.env') })

// Verify API keys are loaded
console.log('🔑 API Keys Status:')
console.log('   OpenRouteService:', process.env.OPENROUTESERVICE_API_KEY ? '✓ Loaded' : '✗ Missing')
console.log('   OpenWeatherMap:', process.env.OPENWEATHERMAP_API_KEY ? '✓ Loaded' : '✗ Missing')
console.log('   Strava:', process.env.STRAVA_CLIENT_ID ? '✓ Loaded' : '✗ Missing')

const app = express()
const PORT = process.env.PORT || 3001

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}))
app.use(express.json())

// API Routes
app.use('/api/routes', routesRouter)
app.use('/api/weather', weatherRouter)
app.use('/api/geocode', geocodeRouter)
app.use('/api/preferences', preferencesRouter)

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err)
  res.status(err.status || 500).json({
    error: true,
    message: err.message || 'Errore interno del server'
  })
})

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: true,
    message: 'Endpoint non trovato'
  })
})

// Initialize database and start server
async function startServer() {
  try {
    await initDatabase()
    app.listen(PORT, () => {
      console.log(`🚴 Bike Manager Backend running on port ${PORT}`)
      console.log(`   Health check: http://localhost:${PORT}/api/health`)
    })
  } catch (error) {
    console.error('Failed to start server:', error)
    process.exit(1)
  }
}

startServer()
