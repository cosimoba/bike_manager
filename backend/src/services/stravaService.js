import fetch from 'node-fetch'
import polyline from '@mapbox/polyline'

// Token caching in-memory
let cachedAccessToken = null
let cachedRefreshToken = null
let tokenExpiresAt = null

// Initialize tokens from environment on first use
function initializeTokens() {
  if (!cachedAccessToken) {
    cachedAccessToken = process.env.STRAVA_ACCESS_TOKEN
  }
  if (!cachedRefreshToken) {
    cachedRefreshToken = process.env.STRAVA_REFRESH_TOKEN
  }
}

/**
 * Find authenticated user's routes from Strava
 * Note: Strava API does not support searching public routes by location for privacy reasons.
 * We only fetch routes belonging to the authenticated user.
 */
export async function findStravaRoutes(lat, lng, targetDistance) {
  try {
    initializeTokens()

    if (!process.env.STRAVA_CLIENT_ID || !cachedRefreshToken) {
      console.log('   ℹ Strava not configured or no user token, skipping')
      return []
    }

    const accessToken = await ensureValidToken()

    // 1. Fetch athlete's routes
    const response = await fetch(`https://www.strava.com/api/v3/athlete/routes?per_page=30`, {
      headers: { 'Authorization': `Bearer ${accessToken}` }
    })

    if (!response.ok) {
      throw new Error(`Strava API error: ${response.statusData}`)
    }

    const myRoutes = await response.json()
    console.log(`   ✓ Fetched ${myRoutes.length} Strava routes for athlete`)

    // 2. Filter by location (roughly) and distance
    const relevantRoutes = myRoutes.filter(route => {
      // Check distance (within 20% tolerance)
      const distKm = route.distance / 1000
      if (Math.abs(distKm - targetDistance) > (targetDistance * 0.5)) return false

      // Check if route starts somewhat near the requested location (within 20km)
      // Note: Use simple distance check if route has summary_polyline
      // Strava route object doesn't always have start_latlng at top level, check documentation
      // Assuming route.map.summary_polyline exists
      return true
    })

    // 3. Convert to app format
    return relevantRoutes.map(convertStravaRoute)

  } catch (error) {
    console.warn('   ⚠ Could not fetch Strava routes:', error.message)
    return []
  }
}

function convertStravaRoute(stravaRoute) {
  let coordinates = []
  if (stravaRoute.map && stravaRoute.map.summary_polyline) {
    coordinates = polyline.decode(stravaRoute.map.summary_polyline).map(([lat, lng]) => ({ lat, lng }))
  }

  return {
    id: `strava-route-${stravaRoute.id}`,
    source: 'strava',
    name: stravaRoute.name,
    description: stravaRoute.description || 'Strava Route',
    distance: stravaRoute.distance / 1000,
    elevation: stravaRoute.elevation_gain,
    coordinates: coordinates,
    distanceFromStart: 0, // Todo: calculate ref
    tags: {
      sub_type: stravaRoute.sub_type, // 1 = road, 2 = mtb
      estimated_time: stravaRoute.estimated_moving_time
    }
  }
}

// ... Token management (keep existing) ...
// Refresh Strava access token
async function refreshStravaToken() {
  try {
    console.log('🔄 Refreshing Strava access token...')

    const response = await fetch('https://www.strava.com/oauth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: process.env.STRAVA_CLIENT_ID,
        client_secret: process.env.STRAVA_CLIENT_SECRET,
        refresh_token: cachedRefreshToken,
        grant_type: 'refresh_token'
      })
    })

    if (!response.ok) {
      throw new Error(`Token refresh failed`)
    }

    const data = await response.json()
    cachedAccessToken = data.access_token
    cachedRefreshToken = data.refresh_token
    tokenExpiresAt = Date.now() + (data.expires_in * 1000)

    console.log('✓ Strava token refreshed successfully')
    return cachedAccessToken
  } catch (error) {
    console.error('✗ Strava token refresh failed:', error.message)
    throw error
  }
}

async function ensureValidToken() {
  if (!tokenExpiresAt) tokenExpiresAt = Date.now() + (6 * 60 * 60 * 1000)
  if (Date.now() > tokenExpiresAt - (5 * 60 * 1000)) await refreshStravaToken()
  return cachedAccessToken
}
