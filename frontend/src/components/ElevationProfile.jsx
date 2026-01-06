import { useMemo } from 'react'

function ElevationProfile({ elevationData }) {
  if (!elevationData || elevationData.length === 0) {
    return null
  }

  const { minElev, maxElev, points, totalDistance } = useMemo(() => {
    const elevations = elevationData.map(p => p.elevation)
    const min = Math.min(...elevations)
    const max = Math.max(...elevations)
    const total = elevationData[elevationData.length - 1]?.distance || 0

    // Create SVG path points
    const pathPoints = elevationData.map((point, index) => {
      const x = (point.distance / total) * 100
      const y = 100 - ((point.elevation - min) / (max - min || 1)) * 100
      return `${x},${y}`
    })

    return {
      minElev: min,
      maxElev: max,
      points: pathPoints.join(' '),
      totalDistance: total
    }
  }, [elevationData])

  return (
    <div className="absolute bottom-0 left-0 right-0 h-32 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 z-[1000]">
      <div className="h-full p-4 flex gap-4">
        {/* Y-axis labels */}
        <div className="flex flex-col justify-between text-xs text-gray-500 dark:text-gray-400 w-12">
          <span>{maxElev.toFixed(0)} m</span>
          <span>{((maxElev + minElev) / 2).toFixed(0)} m</span>
          <span>{minElev.toFixed(0)} m</span>
        </div>

        {/* Chart area */}
        <div className="flex-1 relative">
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="w-full h-full"
          >
            {/* Grid lines */}
            <line x1="0" y1="25" x2="100" y2="25" stroke="#e5e7eb" strokeWidth="0.5" />
            <line x1="0" y1="50" x2="100" y2="50" stroke="#e5e7eb" strokeWidth="0.5" />
            <line x1="0" y1="75" x2="100" y2="75" stroke="#e5e7eb" strokeWidth="0.5" />

            {/* Elevation area */}
            <polygon
              points={`0,100 ${points} 100,100`}
              fill="url(#elevationGradient)"
              opacity="0.5"
            />

            {/* Elevation line */}
            <polyline
              points={points}
              fill="none"
              stroke="#10b981"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
            />

            {/* Gradient definition */}
            <defs>
              <linearGradient id="elevationGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0.1" />
              </linearGradient>
            </defs>
          </svg>

          {/* X-axis labels */}
          <div className="absolute bottom-0 left-0 right-0 flex justify-between text-xs text-gray-500 dark:text-gray-400">
            <span>0 km</span>
            <span>{(totalDistance / 2).toFixed(1)} km</span>
            <span>{totalDistance.toFixed(1)} km</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ElevationProfile
