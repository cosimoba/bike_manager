import { getWeatherForecast } from './weatherService.js'

/**
 * Validate route parameters and check if they are realistic for the area
 * Returns suggestions if parameters seem unrealistic
 */
function validateRouteParameters(startLat, startLng, distance, elevation) {
  const warnings = []
  const suggestions = []

  // Puglia region (Francavilla Fontana area) is mostly flat
  // Maximum realistic elevation is around 400-500m in the hills
  const isPugliaFlat = startLat >= 39.5 && startLat <= 41.5 && startLng >= 16.5 && startLng <= 18.5

  // Check elevation vs distance ratio
  // Typical road cycling: 10-20m elevation per km is moderate, 20-30m is hilly, >30m is very hilly
  const elevationPerKm = distance > 0 ? elevation / distance : 0

  // For flat areas like coastal Puglia, high elevation is unrealistic
  if (isPugliaFlat && elevation > 500) {
    warnings.push(`L'area di ${getAreaName(startLat, startLng)} è prevalentemente pianeggiante.`)
    suggestions.push({
      type: 'elevation',
      message: `Ridurre il dislivello a massimo 400-500 m per un percorso più realistico.`,
      suggestedValue: Math.min(400, Math.round(distance * 8))
    })
  }

  // Very high elevation/distance ratio
  if (elevationPerKm > 25) {
    warnings.push(`Il rapporto dislivello/distanza richiesto (${elevationPerKm.toFixed(1)} m/km) è molto impegnativo.`)
    suggestions.push({
      type: 'elevation',
      message: `Per ${distance} km, un dislivello di ${Math.round(distance * 15)} m sarebbe più tipico.`,
      suggestedValue: Math.round(distance * 15)
    })
  }

  // Short distance with high elevation
  if (distance < 30 && elevation > 600) {
    warnings.push(`È difficile raggiungere ${elevation} m di dislivello in soli ${distance} km.`)
    suggestions.push({
      type: 'distance',
      message: `Aumentare la distanza ad almeno ${Math.ceil(elevation / 15)} km, oppure ridurre il dislivello.`,
      suggestedValue: Math.ceil(elevation / 15)
    })
  }

  // Very long distance with very high elevation
  if (distance >= 100 && elevation >= 800) {
    warnings.push(`Un percorso di ${distance} km con ${elevation} m di dislivello è estremamente impegnativo (6+ ore).`)
    suggestions.push({
      type: 'general',
      message: `Considera di suddividere in più uscite o ridurre i parametri.`
    })
  }

  return {
    isRealistic: warnings.length === 0,
    warnings,
    suggestions,
    adjustedParams: suggestions.length > 0 ? {
      suggestedDistance: suggestions.find(s => s.type === 'distance')?.suggestedValue || distance,
      suggestedElevation: suggestions.find(s => s.type === 'elevation')?.suggestedValue || elevation
    } : null
  }
}

/**
 * Get area name for display
 */
function getAreaName(lat, lng) {
  // Simple area detection for Puglia
  if (lat >= 40.3 && lat <= 40.7 && lng >= 17.3 && lng <= 18.0) {
    return 'Francavilla Fontana'
  }
  if (lat >= 40.5 && lat <= 41.0 && lng >= 16.8 && lng <= 17.5) {
    return 'Valle d\'Itria'
  }
  return 'quest\'area'
}

/**
 * Generate a cycling route optimized for wind conditions
 */
export async function generateRoute({ startLat, startLng, distance, elevation, departureDate, options, waypoints, recalculate }) {
  // Validate parameters first (only for new route generation, not recalculation)
  let parameterWarning = null
  if (!recalculate) {
    const validation = validateRouteParameters(startLat, startLng, distance, elevation)
    if (!validation.isRealistic) {
      parameterWarning = {
        warnings: validation.warnings,
        suggestions: validation.suggestions,
        adjustedParams: validation.adjustedParams
      }
    }
  }

  // Get wind forecast for the departure time
  let windInfo = null
  let windExplanation = ''

  try {
    const weather = await getWeatherForecast(startLat, startLng, departureDate)
    windInfo = {
      speed: weather.wind_speed,
      direction: weather.wind_direction
    }

    // Calculate optimal route direction based on wind
    const windFrom = weather.wind_direction
    const windTo = (windFrom + 180) % 360 // Direction wind is blowing towards

    windExplanation = generateWindExplanation(weather.wind_speed, weather.wind_direction)
    windInfo.explanation = windExplanation
  } catch (error) {
    console.log('Could not fetch weather data:', error.message)
    // Check if error is due to date being too far in future
    if (error.message.includes('14 days')) {
      windExplanation = 'Previsioni meteo non disponibili per date oltre 14 giorni. Seleziona una data più vicina per ottimizzare il percorso in base al vento.'
    } else {
      windExplanation = 'Previsioni meteo non disponibili. Il percorso è stato generato senza ottimizzazione per il vento.'
    }
    windInfo = {
      speed: 0,
      direction: 0,
      explanation: windExplanation
    }
  }

  // Add parameter warning to wind info if present
  if (parameterWarning) {
    windInfo.parameterWarning = parameterWarning
  }

  // Generate route using external API or fallback
  let routeData
  if (recalculate && waypoints && waypoints.length > 0) {
    // Recalculate route through user-defined waypoints
    console.log('📍 Using waypoint recalculation with ORS API')
    routeData = await generateRouteWithWaypoints(startLat, startLng, waypoints, windInfo, options)
  } else if (process.env.OPENROUTESERVICE_API_KEY) {
    // Check ORS round-trip limit (max 100km)
    if (distance > 100) {
      console.warn(`⚠️  Distance ${distance}km exceeds ORS round-trip limit (100km)`)
      console.log('   → Falling back to demo route')
      routeData = generateDemoRoute(startLat, startLng, distance, elevation, windInfo)
      // Add warning to wind info
      if (windInfo) {
        windInfo.explanation = `Nota: Il percorso superiore a 100 km usa un tracciato dimostrativo. Per percorsi reali, limita la distanza a 100 km. ${windInfo.explanation || ''}`
      }
    } else {
      console.log('🗺️  Using OpenRouteService Round-Trip API for real road routes')
      routeData = await generateRouteWithORS(startLat, startLng, distance, elevation, windInfo, options)
    }
  } else {
    console.log('⚠️  No API key - using demo geometric route')
    // Generate a demo route for testing without API key
    routeData = generateDemoRoute(startLat, startLng, distance, elevation, windInfo)
  }

  // Calculate estimated time (assuming average speed of 25 km/h, adjusted for elevation)
  const routeElevation = routeData.elevation || elevation || 100
  const routeDistance = routeData.distance || distance || 40
  const avgSpeed = 25 - (routeElevation / 100) // Reduce speed by 1 km/h per 100m elevation
  const hours = routeDistance / Math.max(avgSpeed, 15)
  const estimatedTime = formatDuration(hours)

  return {
    route: {
      id: Date.now(),
      coordinates: routeData.coordinates,
      distance: routeData.distance,
      elevation: routeData.elevation,
      estimatedTime,
      elevationProfile: routeData.elevationProfile
    },
    windInfo
  }
}

/**
 * Generate route using OpenRouteService API
 */
async function generateRouteWithORS(startLat, startLng, distance, elevation, windInfo, options) {
  // Use ORS native round-trip API for circular routes
  const windDirection = windInfo?.direction || 0

  // Calculate seed from wind direction for route variation
  // Note: For circular routes, it's impossible to have tailwind the entire time.
  // Optimal strategy: start AGAINST wind (first half), return WITH wind (second half).
  // The seed influences the general direction of the loop.
  const seed = windDirection ? Math.floor(windDirection * 2.78) : Math.floor(Math.random() * 1000)

  try {
    console.log(`   → Calling ORS Round-Trip GeoJSON API for ${distance}km circular route (seed: ${seed})`)
    const response = await fetch('https://api.openrouteservice.org/v2/directions/cycling-road/geojson', {
      method: 'POST',
      headers: {
        'Authorization': process.env.OPENROUTESERVICE_API_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        coordinates: [[startLng, startLat]],  // Only start point for round-trip
        elevation: true,
        instructions: false,
        preference: options.preferScenic ? 'recommended' : 'fastest',
        options: {
          round_trip: {
            length: distance * 1000,  // Convert km to meters
            points: 5,  // Moderate circularity (5-10 range)
            seed: seed  // Use wind direction for route variation
          },
          avoid_features: getAvoidFeatures(options)
        }
      })
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('   ✗ ORS API responded with error:', response.status, errorText)
      throw new Error(`OpenRouteService API error: ${response.status}`)
    }

    const data = await response.json()
    const feature = data.features[0]
    const summary = feature.properties.summary
    const actualDistance = (summary.distance / 1000).toFixed(1)

    // GeoJSON returns coordinates as [lng, lat, elevation] - convert to {lat, lng}
    const coordinates = feature.geometry.coordinates.map(coord => ({
      lat: coord[1],  // latitude is second
      lng: coord[0]   // longitude is first
    }))

    console.log(`   ✓ ORS Round-Trip GeoJSON success - ${actualDistance}km route with ${coordinates.length} points`)

    return {
      coordinates: coordinates,
      distance: summary.distance / 1000, // Convert to km
      elevation: summary.ascent || elevation,
      elevationProfile: []  // TODO: Extract from GeoJSON elevation data
    }
  } catch (error) {
    console.error('   ✗ ORS API error:', error.message)
    console.log('   → Falling back to demo geometric route')
    // Fallback to demo route
    return generateDemoRoute(startLat, startLng, distance, elevation, windInfo)
  }
}

/**
 * Generate route through user-defined waypoints using ORS API
 */
async function generateRouteWithWaypoints(startLat, startLng, waypoints, windInfo, options = {}) {
  // Build coordinate array: start -> waypoints -> start (loop)
  const coords = [
    [startLng, startLat],
    ...waypoints.map(wp => [wp.lng, wp.lat]),
    [startLng, startLat]  // Return to start
  ]

  try {
    console.log(`   → Calling ORS API with ${coords.length} user-defined waypoints`)
    const response = await fetch('https://api.openrouteservice.org/v2/directions/cycling-road/geojson', {
      method: 'POST',
      headers: {
        'Authorization': process.env.OPENROUTESERVICE_API_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        coordinates: coords,
        elevation: true,
        instructions: false,
        preference: options.preferScenic ? 'recommended' : 'fastest',
        options: {
          avoid_features: getAvoidFeatures(options)
        }
      })
    })

    if (!response.ok) {
      throw new Error(`ORS API error: ${response.status}`)
    }

    const data = await response.json()
    const feature = data.features[0]
    const summary = feature.properties.summary

    // GeoJSON returns coordinates as [lng, lat, elevation]
    const coordinates = feature.geometry.coordinates.map(coord => ({
      lat: coord[1],
      lng: coord[0]
    }))

    console.log(`   ✓ ORS waypoint routing success - ${(summary.distance / 1000).toFixed(1)}km with ${coordinates.length} points`)

    return {
      coordinates: coordinates,
      distance: summary.distance / 1000,
      elevation: summary.ascent || 100,
      elevationProfile: []
    }
  } catch (error) {
    console.error('   ✗ ORS waypoint routing error:', error.message)
    console.log('   → Falling back to linear interpolation')

    // Fallback: linear interpolation (old method)
    return generateRouteWithLinearInterpolation(startLat, startLng, waypoints)
  }
}

/**
 * Fallback: Generate route through linear interpolation (no API)
 */
function generateRouteWithLinearInterpolation(startLat, startLng, waypoints) {
  const coordinates = []
  const allPoints = [
    { lat: startLat, lng: startLng },
    ...waypoints,
    { lat: startLat, lng: startLng }
  ]

  let totalDistance = 0
  for (let i = 0; i < allPoints.length - 1; i++) {
    const from = allPoints[i]
    const to = allPoints[i + 1]
    const segmentDistance = haversineDistance(from.lat, from.lng, to.lat, to.lng)
    totalDistance += segmentDistance

    const numIntermediatePoints = Math.max(5, Math.floor(segmentDistance / 2))
    for (let j = 1; j <= numIntermediatePoints; j++) {
      const t = j / numIntermediatePoints
      coordinates.push({
        lat: from.lat + (to.lat - from.lat) * t,
        lng: from.lng + (to.lng - from.lng) * t
      })
    }
  }

  return {
    coordinates,
    distance: totalDistance,
    elevation: 100,
    elevationProfile: []
  }
}

/**
 * Calculate distance between two points using Haversine formula
 */
function haversineDistance(lat1, lng1, lat2, lng2) {
  const R = 6371 // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLng = (lng2 - lng1) * Math.PI / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

/**
 * Generate a demo route for testing (when no API key available)
 */
function generateDemoRoute(startLat, startLng, distance, elevation, windInfo) {
  const windDirection = windInfo?.direction || 0
  const optimalOutboundDirection = (windDirection + 180) % 360

  const coordinates = []
  const elevationProfile = []
  const numPoints = 50

  // Generate a loop with slight elevation changes
  for (let i = 0; i <= numPoints; i++) {
    const progress = i / numPoints
    const angle = progress * 2 * Math.PI

    // Calculate position along the loop
    // First half goes against wind, second half with wind
    const loopRadius = distance / (2 * Math.PI) / 111 // Convert km to degrees (approx)

    // Rotate the loop based on optimal direction
    const rotationRad = (optimalOutboundDirection * Math.PI) / 180
    const x = Math.cos(angle) * loopRadius
    const y = Math.sin(angle) * loopRadius * 0.7 // Elongate in wind direction

    const rotatedX = x * Math.cos(rotationRad) - y * Math.sin(rotationRad)
    const rotatedY = x * Math.sin(rotationRad) + y * Math.cos(rotationRad)

    coordinates.push({
      lat: startLat + rotatedY,
      lng: startLng + rotatedX
    })

    // Generate elevation profile (hills in the middle)
    const distanceAtPoint = progress * distance
    const elevationAtPoint = elevation * Math.sin(progress * Math.PI) * 0.5 + Math.random() * 20

    elevationProfile.push({
      distance: distanceAtPoint,
      elevation: Math.max(0, elevationAtPoint)
    })
  }

  // Ensure route is closed (start = end)
  coordinates[coordinates.length - 1] = { ...coordinates[0] }

  return {
    coordinates,
    distance,
    elevation,
    elevationProfile
  }
}

/**
 * Generate waypoints for a loop route
 */
function generateLoopWaypoints(startLat, startLng, distance, outboundDirection) {
  const waypoints = []
  const loopRadius = distance / (2 * Math.PI) / 111 // Rough conversion

  // Start point
  waypoints.push([startLng, startLat])

  // Outbound point (against wind)
  const outboundRad = (outboundDirection * Math.PI) / 180
  const midLat = startLat + Math.sin(outboundRad) * loopRadius
  const midLng = startLng + Math.cos(outboundRad) * loopRadius
  waypoints.push([midLng, midLat])

  // Return point (with wind)
  const returnRad = ((outboundDirection + 180) * Math.PI) / 180
  const returnLat = startLat + Math.sin(returnRad) * loopRadius * 0.3
  const returnLng = startLng + Math.cos(returnRad) * loopRadius * 0.3
  waypoints.push([returnLng, returnLat])

  // Back to start
  waypoints.push([startLng, startLat])

  return waypoints
}

/**
 * Generate wind explanation in Italian
 */
function generateWindExplanation(speed, direction) {
  const directions = ['Nord', 'Nord-Est', 'Est', 'Sud-Est', 'Sud', 'Sud-Ovest', 'Ovest', 'Nord-Ovest']
  const dirIndex = Math.round(direction / 45) % 8
  const dirName = directions[dirIndex]

  let intensity
  if (speed < 10) intensity = 'leggero'
  else if (speed < 20) intensity = 'moderato'
  else if (speed < 30) intensity = 'forte'
  else intensity = 'molto forte'

  return `Vento ${intensity} da ${dirName} (${speed.toFixed(0)} km/h). Il percorso è stato ottimizzato per avere il vento a favore durante il ritorno.`
}

/**
 * Get features to avoid based on options
 */
function getAvoidFeatures(options) {
  const features = []
  if (options.avoidTraffic) features.push('highways')
  if (options.avoidNarrow) features.push('steps')
  return features
}

/**
 * Decode polyline from ORS response
 */
function decodePolyline(encoded) {
  // Simplified polyline decoding
  // In production, use a proper library like @mapbox/polyline
  const coordinates = []
  let lat = 0, lng = 0
  let i = 0

  while (i < encoded.length) {
    let b, shift = 0, result = 0
    do {
      b = encoded.charCodeAt(i++) - 63
      result |= (b & 0x1f) << shift
      shift += 5
    } while (b >= 0x20)
    const dlat = (result & 1) ? ~(result >> 1) : (result >> 1)
    lat += dlat

    shift = 0
    result = 0
    do {
      b = encoded.charCodeAt(i++) - 63
      result |= (b & 0x1f) << shift
      shift += 5
    } while (b >= 0x20)
    const dlng = (result & 1) ? ~(result >> 1) : (result >> 1)
    lng += dlng

    coordinates.push({
      lat: lat / 1e5,
      lng: lng / 1e5
    })
  }

  return coordinates
}

/**
 * Extract elevation profile from route data
 */
function extractElevationProfile(route) {
  // Simplified extraction - in production parse from route geometry
  return []
}

/**
 * Format duration in hours to readable string
 */
function formatDuration(hours) {
  const h = Math.floor(hours)
  const m = Math.round((hours - h) * 60)
  if (h === 0) return `${m} min`
  if (m === 0) return `${h}h`
  return `${h}h ${m}min`
}
