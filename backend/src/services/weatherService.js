const OPENWEATHERMAP_API_KEY = process.env.OPENWEATHERMAP_API_KEY

/**
 * Get weather forecast for a location and time
 * Uses Open-Meteo free API if no OpenWeatherMap key is configured
 */
export async function getWeatherForecast(lat, lon, datetime) {
  const targetDate = new Date(datetime)
  const now = new Date()

  // Check if date is within forecast range (14 days)
  const daysDiff = (targetDate - now) / (1000 * 60 * 60 * 24)
  if (daysDiff > 14) {
    throw new Error('Weather forecast not available for dates more than 14 days in the future')
  }

  // Use Open-Meteo (free, no API key needed)
  return await getOpenMeteoForecast(lat, lon, targetDate)
}

/**
 * Get weather from Open-Meteo API (free, no API key required)
 */
async function getOpenMeteoForecast(lat, lon, targetDate) {
  try {
    const dateStr = targetDate.toISOString().split('T')[0]

    const response = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=wind_speed_10m,wind_direction_10m&start_date=${dateStr}&end_date=${dateStr}&timezone=auto`
    )

    if (!response.ok) {
      throw new Error('Open-Meteo API error')
    }

    const data = await response.json()

    // Find the hour closest to target time
    const targetHour = targetDate.getHours()
    const hourIndex = Math.min(targetHour, (data.hourly.time?.length || 1) - 1)

    const windSpeed = data.hourly.wind_speed_10m?.[hourIndex] || 10
    const windDirection = data.hourly.wind_direction_10m?.[hourIndex] || 0

    return {
      wind_speed: windSpeed,
      wind_direction: windDirection,
      temperature: null, // Not requested from this endpoint
      description: null
    }
  } catch (error) {
    console.error('Open-Meteo API error:', error)
    // Return default values if API fails
    return {
      wind_speed: 10,
      wind_direction: 180,
      temperature: null,
      description: 'Previsioni non disponibili'
    }
  }
}

/**
 * Get weather from OpenWeatherMap API (if API key is configured)
 */
async function getOpenWeatherMapForecast(lat, lon, targetDate) {
  if (!OPENWEATHERMAP_API_KEY) {
    throw new Error('OpenWeatherMap API key not configured')
  }

  const response = await fetch(
    `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${OPENWEATHERMAP_API_KEY}&units=metric`
  )

  if (!response.ok) {
    throw new Error('OpenWeatherMap API error')
  }

  const data = await response.json()

  // Find the forecast closest to the target time
  const targetTime = targetDate.getTime()
  let closest = data.list[0]
  let minDiff = Math.abs(new Date(closest.dt * 1000) - targetTime)

  for (const forecast of data.list) {
    const diff = Math.abs(new Date(forecast.dt * 1000) - targetTime)
    if (diff < minDiff) {
      minDiff = diff
      closest = forecast
    }
  }

  return {
    wind_speed: closest.wind.speed * 3.6, // Convert m/s to km/h
    wind_direction: closest.wind.deg,
    temperature: closest.main.temp,
    description: closest.weather[0]?.description
  }
}
