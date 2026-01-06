function WindIndicator({ direction, speed }) {
  // Convert wind direction (degrees from N) to rotation for arrow
  // 0 = North, 90 = East, 180 = South, 270 = West
  const rotation = direction

  // Determine wind intensity label
  const getIntensityLabel = (speed) => {
    if (speed < 10) return 'Leggero'
    if (speed < 20) return 'Moderato'
    if (speed < 30) return 'Forte'
    return 'Molto forte'
  }

  // Get wind direction name
  const getDirectionName = (deg) => {
    const directions = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO']
    const index = Math.round(deg / 45) % 8
    return directions[index]
  }

  return (
    <div className="absolute top-16 right-4 z-[1000] bg-white dark:bg-gray-800 rounded-lg shadow-lg p-3">
      <div className="flex items-center gap-3">
        {/* Wind arrow */}
        <div
          className="w-10 h-10 flex items-center justify-center bg-blue-100 dark:bg-blue-900 rounded-full"
          style={{ transform: `rotate(${rotation}deg)` }}
        >
          <svg
            className="w-6 h-6 text-blue-600 dark:text-blue-400"
            fill="currentColor"
            viewBox="0 0 24 24"
          >
            <path d="M12 2L8 10H11V22H13V10H16L12 2Z" />
          </svg>
        </div>

        {/* Wind info */}
        <div className="text-sm">
          <div className="font-medium text-text-light dark:text-text-dark">
            Vento da {getDirectionName(direction)}
          </div>
          <div className="text-gray-500 dark:text-gray-400">
            {speed.toFixed(0)} km/h • {getIntensityLabel(speed)}
          </div>
        </div>
      </div>
    </div>
  )
}

export default WindIndicator
