/**
 * Service to find existing cycling routes from various sources
 * Priority: Strava Routes -> OpenStreetMap Routes -> Algorithm-generated
 */

import { findStravaRoutes } from './stravaService.js'
import { validateRoute } from './routeValidator.js'

const OVERPASS_API = 'https://overpass-api.de/api/interpreter'

// Simple in-memory cache to avoid overloading Overpass API
const routeCache = new Map()
const CACHE_TTL = 30 * 60 * 1000 // 30 minutes

/**
 * Search for existing cycling routes near a location
 */
export async function findExistingRoutes(lat, lng, targetDistance, maxResults = 10) {
  const routes = []

  // 1. Try OpenStreetMap cycling routes first
  try {
    const osmRoutes = await findOSMCyclingRoutes(lat, lng, targetDistance)
    routes.push(...osmRoutes)
  } catch (error) {
    console.warn('Could not fetch OSM routes:', error.message)
  }

  // 2. Try Strava segments if API is configured
  if (process.env.STRAVA_CLIENT_ID && process.env.STRAVA_REFRESH_TOKEN) {
    try {
      const stravaRoutes = await findStravaRoutes(lat, lng, targetDistance)
      routes.push(...stravaRoutes)
      console.log(`   ✓ Added ${stravaRoutes.length} Strava routes`)
    } catch (error) {
      console.warn('Could not fetch Strava segments:', error.message)
    }
  }

  // Filter and sort by distance match and limit results
  const validRoutes = routes
    .map(route => {
      const validation = validateRoute(route)
      // Attach validation flags to route for UI
      return { ...route, validation: validation.flags, isValid: validation.isValid, invalidReason: validation.reasons[0] }
    })
    .filter(route => route.isValid) // STRICT FILTER: Only valid routes

  validRoutes.sort((a, b) => {
    const aDiff = Math.abs(a.distance - targetDistance)
    const bDiff = Math.abs(b.distance - targetDistance)
    return aDiff - bDiff
  })

  return validRoutes.slice(0, maxResults)
}

/**
 * Find cycling routes from OpenStreetMap via Overpass API
 */
async function findOSMCyclingRoutes(lat, lng, targetDistance) {
  // Check cache first
  const cacheKey = `${lat.toFixed(2)},${lng.toFixed(2)}`
  const cached = routeCache.get(cacheKey)
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    console.log('   ℹ Using cached OSM routes')
    return cached.routes
  }

  const radius = 25000 // Search radius in meters (25km to capture more regional connections)

  // Overpass QL query to find bicycle routes
  const query = `
    [out:json][timeout:45];
    (
      // Bicycle route relations
      relation["route"="bicycle"]["surface"!~"gravel|dirt|earth|sand|unpaved"]["highway"!~"track|path"](around:${radius},${lat},${lng});

      // National/regional cycling routes
      relation["network"~"ncn|rcn|lcn"]["route"="bicycle"](around:${radius},${lat},${lng});
    );
    out geom;
  `

  try {
    const response = await fetch(OVERPASS_API, {
      method: 'POST',
      body: `data=${encodeURIComponent(query)}`,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    })

    if (!response.ok) {
      throw new Error(`Overpass API error: ${response.status} `)
    }

    const data = await response.json()

    const rawRoutes = data.elements
      .filter(el => el.type === 'relation' && el.members && el.members.length > 0)

    // Process and convert OSM data to our route format
    const processedRoutes = []

    for (const el of rawRoutes) {
      try {
        const route = convertOSMRoute(el, lat, lng)
        if (route) {
          // VALIDATION STEP
          const validation = validateRoute(route)

          if (validation.isValid) {
            // Additional check: Distance relevance
            // If the route is massive (e.g. EuroVelo > 300km) when user asked for 50km, it's not useful
            // Threshold: 3x target distance OR hard cap of 300km (unless target is huge)
            const maxAllowed = Math.max(300, targetDistance * 3)

            if (route.distance > maxAllowed) {
              console.log(`   ℹ Skipping route "${route.name}" (${route.distance.toFixed(0)}km) - too long for request`)
            } else {
              route.validation = validation.flags
              route.isValid = true
              processedRoutes.push(route)
            }
          } else {
            // Silently filter invalid routes to avoid clutter
          }
        }
      } catch (err) {
        console.warn(`   ⚠️ Failed to convert OSM route ${el.id}`)
      }
    }

    console.log(`   ✓ Found ${processedRoutes.length} valid OSM cycling routes`)

    // Cache the results
    routeCache.set(cacheKey, {
      routes: processedRoutes,
      timestamp: Date.now()
    })

    return processedRoutes

  } catch (error) {
    console.error('Overpass API error:', error)
    return []
  }
}

/**
 * Convert OSM relation to our route format
 */
function convertOSMRoute(relation, startLat, startLng) {
  try {
    const tags = relation.tags || {}

    // Extract route name
    const name = tags.name || tags.ref || 'Unnamed route'

    // Extract coordinates from geometry
    const coordinates = []

    if (relation.members) {
      for (const member of relation.members) {
        if (member.geometry && Array.isArray(member.geometry)) {
          for (const point of member.geometry) {
            coordinates.push({
              lat: point.lat,
              lng: point.lon
            })
          }
        }
      }
    }

    if (coordinates.length < 2) {
      return null
    }

    // Calculate route distance
    const distance = calculateRouteDistance(coordinates)

    // Calculate distance from start point
    const distanceFromStart = haversineDistance(
      startLat,
      startLng,
      coordinates[0].lat,
      coordinates[0].lng
    )

    return {
      id: `osm - ${relation.id} `,
      source: 'osm',
      name: name,
      description: tags.description || `${tags.network || 'Local'} cycling route`,
      distance: distance,
      coordinates: coordinates,
      elevation: null, // OSM doesn't provide elevation directly
      distanceFromStart: distanceFromStart,
      tags: {
        network: tags.network,
        ref: tags.ref,
        operator: tags.operator,
        surface: tags.surface, // Pass surface for validation
        highway: tags.highway
      }
    }

  } catch (error) {
    console.error('Error converting OSM route:', error)
    return null
  }
}

/**
 * Calculate total distance of a route
 */
function calculateRouteDistance(coordinates) {
  let totalDistance = 0
  for (let i = 0; i < coordinates.length - 1; i++) {
    totalDistance += haversineDistance(
      coordinates[i].lat,
      coordinates[i].lng,
      coordinates[i + 1].lat,
      coordinates[i + 1].lng
    )
  }
  return totalDistance
}

/**
 * Calculate distance between two points using Haversine formula
 */
function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371 // Earth radius in km
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

function toRad(degrees) {
  return degrees * (Math.PI / 180)
}
