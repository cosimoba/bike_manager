/**
 * Service to validate route quality and safety
 * Enforces "Asphalt Only" and "Complete Route" constraints
 */



// Surface tags that are definitely NOT suitable for road bikes
const BAD_SURFACES = [
  'gravel', 'dirt', 'earth', 'grass', 'sand', 'wood', 'unpaved', 'compacted', 'fine_gravel', 'ground'
]

// Highway tags that are usually not for road bikes (unless explicitly paved)
const BAD_HIGHWAYS = [
  'track', 'path', 'footway', 'steps', 'bridleway'
]

// Good surface tags (for override)
const GOOD_SURFACES = [
  'asphalt', 'paved', 'concrete', 'metal'
]

/**
 * Validate a route against safety and quality constraints
 */
export function validateRoute(route) {
  const result = {
    isValid: true,
    reasons: [],
    flags: {
      isLoop: false,
      hasUnpavedSections: false,
      isVerified: route.source !== 'ors' // ORS routes are "generated", others "verified"
    }
  }

  // 1. Topology Check (Loop vs Point-to-Point vs Segment)
  const coords = route.coordinates
  if (!coords || coords.length < 2) {
    return { isValid: false, reasons: ['No coordinates'], flags: result.flags }
  }

  const startPoint = coords[0]
  const endPoint = coords[coords.length - 1]
  const gap = haversineDistance(startPoint.lat, startPoint.lng, endPoint.lat, endPoint.lng)
  const totalDist = route.distance

  // It's a loop if start/end are close (< 500m)
  if (gap < 0.5) {
    result.flags.isLoop = true
  } else {
    // If not a loop, it must be a substantial point-to-point route
    // If it's short (< 5km) and not a loop, it's likely a random segment -> INVALID
    if (totalDist < 5) {
      result.isValid = false
      result.reasons.push('Route is too short and not a loop (likely a segment)')
    }
  }

  // 2. Surface Check (Asphalt Guard)
  // This requires the route to have 'tags' or 'segments' data. 
  // OSM routes often come with surface tags in their ways.
  // If we don't have granular data, we rely on the main tags.
  if (route.tags) {
    if (hasBadSurfaceTags(route.tags)) {
      result.flags.hasUnpavedSections = true
      result.isValid = false // STRICT FILTER
      result.reasons.push('Contains unpaved surfaces')
    }
  }

  return result
}

function hasBadSurfaceTags(tags) {
  if (!tags) return false

  // Check main route tags
  if (BAD_SURFACES.includes(tags.surface)) return true

  // If it's a "track" and NOT explicitly paved -> Bad
  if (BAD_HIGHWAYS.includes(tags.highway) && !GOOD_SURFACES.includes(tags.surface)) {
    return true
  }

  return false
}

// Helper needed if not imported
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
