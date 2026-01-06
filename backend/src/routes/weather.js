import { Router } from 'express'
import { getWeatherForecast } from '../services/weatherService.js'

const router = Router()

// Get weather forecast for a location and time
router.get('/forecast', async (req, res, next) => {
  try {
    const { lat, lon, datetime } = req.query

    if (!lat || !lon) {
      return res.status(400).json({
        error: true,
        message: 'Coordinate richieste (lat, lon)'
      })
    }

    const forecast = await getWeatherForecast(
      parseFloat(lat),
      parseFloat(lon),
      datetime || new Date().toISOString()
    )

    res.json(forecast)
  } catch (error) {
    if (error.message.includes('forecast not available')) {
      return res.status(400).json({
        error: true,
        message: 'Previsioni meteo non disponibili per la data selezionata. Seleziona una data entro i prossimi 14 giorni.'
      })
    }
    next(error)
  }
})

export default router
