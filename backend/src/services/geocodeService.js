/**
 * Geocode an address using Nominatim (OpenStreetMap)
 */
export async function geocodeAddress(address) {
  try {
    // Add Italy bias for better results
    const searchQuery = address.toLowerCase().includes('italy') || address.toLowerCase().includes('italia')
      ? address
      : `${address}, Italy`

    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=5&addressdetails=1`,
      {
        headers: {
          'User-Agent': 'BikeManager/1.0 (cycling route planner)'
        }
      }
    )

    if (!response.ok) {
      throw new Error('Geocoding service error')
    }

    const data = await response.json()

    return data.map(result => ({
      lat: parseFloat(result.lat),
      lon: parseFloat(result.lon),
      display_name: result.display_name,
      type: result.type,
      address: result.address
    }))
  } catch (error) {
    console.error('Geocoding error:', error)
    throw new Error('Impossibile geocodificare l\'indirizzo')
  }
}

/**
 * Reverse geocode coordinates to address
 */
export async function reverseGeocode(lat, lon) {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1`,
      {
        headers: {
          'User-Agent': 'BikeManager/1.0 (cycling route planner)'
        }
      }
    )

    if (!response.ok) {
      throw new Error('Reverse geocoding service error')
    }

    const data = await response.json()

    return {
      display_name: data.display_name,
      address: data.address
    }
  } catch (error) {
    console.error('Reverse geocoding error:', error)
    return null
  }
}
