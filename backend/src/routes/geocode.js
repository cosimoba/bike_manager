import { Router } from 'express'
import { geocodeAddress } from '../services/geocodeService.js'

const router = Router()

// Geocode an address
router.get('/', async (req, res, next) => {
  try {
    const { address } = req.query

    if (!address) {
      return res.status(400).json({
        error: true,
        message: 'Indirizzo richiesto'
      })
    }

    const results = await geocodeAddress(address)
    res.json({ results })
  } catch (error) {
    next(error)
  }
})

export default router
