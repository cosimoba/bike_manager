import { useStore } from '../store/useStore'

export default function RouteSelector() {
  const foundRoutes = useStore(state => state.foundRoutes)
  const showingRouteSelector = useStore(state => state.showingRouteSelector)
  const previewRoute = useStore(state => state.previewRoute)
  const previewFoundRoute = useStore(state => state.previewFoundRoute)
  const selectFoundRoute = useStore(state => state.selectFoundRoute)
  const generateNewRoute = useStore(state => state.generateNewRoute)
  const theme = useStore(state => state.theme)

  if (!showingRouteSelector || foundRoutes.length === 0) {
    return null
  }

  const isDark = theme === 'dark'

  return (
    <div className={`mt-4 space-y-3 ${isDark ? 'text-gray-100' : 'text-gray-900'}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className={`text-sm font-semibold ${isDark ? 'text-gray-100' : 'text-gray-900'}`}>
          {foundRoutes.length} Percors{foundRoutes.length === 1 ? 'o trovato' : 'i trovati'}
        </h3>
        <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
          Clicca per anteprima
        </span>
      </div>

      {/* Routes List */}
      <ul className="space-y-2 max-h-[400px] overflow-y-auto pr-2" role="list">
        {foundRoutes.map((route, index) => {
          const isPreview = previewRoute?.id === route.id
          const sourceName = route.source === 'osm' ? 'OpenStreetMap' :
            route.source === 'strava' ? 'Strava' :
              route.source || 'Unknown'

          return (
            <div
              key={route.id || index}
              onClick={() => {
                console.log('🔵 Preview route clicked:', route.name, 'coordinates:', route.coordinates?.length)
                previewFoundRoute(route)
              }}
              role="article"
              aria-label={`Route: ${route.name || `Percorso ${index + 1}`}`}
              className={`
                route-card relative p-3 rounded-lg border-2 cursor-pointer transition-all
                ${isPreview
                  ? isDark
                    ? 'border-blue-500 bg-blue-950/30'
                    : 'border-blue-500 bg-blue-50'
                  : isDark
                    ? 'border-gray-700 bg-gray-800 hover:border-gray-600'
                    : 'border-gray-300 bg-white hover:border-gray-400'
                }
              `}
              data-route-id={route.id}
            >
              {/* Route Name & Source */}
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h4 className={`font-semibold text-sm ${isDark ? 'text-gray-100' : 'text-gray-900'}`}>
                      {route.name || `Percorso ${index + 1}`}
                    </h4>
                    {/* Validation Badges */}
                    <div className="flex space-x-1">
                      {route.validation?.isVerified && (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-green-100 text-green-800 border border-green-200" title="Validato da ciclisti reali">
                          ✓ Verified
                        </span>
                      )}
                      {route.validation?.isLoop && (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-blue-100 text-blue-800 border border-blue-200" title="Percorso ad anello">
                          ↺ Anello
                        </span>
                      )}
                      {!route.validation?.isVerified && (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-yellow-100 text-yellow-800 border border-yellow-200" title="Generato da algoritmo">
                          ⚠ AI Gen
                        </span>
                      )}
                    </div>
                  </div>
                  <p className={`text-xs mt-0.5 ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>
                    📍 {sourceName}
                  </p>
                </div>
              </div>

              {/* Description */}
              {route.description && (
                <p className={`text-xs mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  {route.description}
                </p>
              )}

              {/* Route Stats Grid */}
              <div className="grid grid-cols-2 gap-2 mb-3 text-xs">
                {/* Distance */}
                <div className={`${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  <span className={isDark ? 'text-gray-500' : 'text-gray-500'}>Distanza:</span>
                  <span className="ml-1 font-semibold">{route.distance?.toFixed(1) || '?'} km</span>
                </div>

                {/* Elevation */}
                <div className={`${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  <span className={isDark ? 'text-gray-500' : 'text-gray-500'}>Dislivello:</span>
                  <span className="ml-1 font-semibold">
                    {route.elevation ? `${Math.round(route.elevation)} m` : 'N/A'}
                  </span>
                </div>

                {/* Estimated Time */}
                <div className={`${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  <span className={isDark ? 'text-gray-500' : 'text-gray-500'}>Tempo:</span>
                  <span className="ml-1 font-semibold">{route.estimatedTime || 'N/A'}</span>
                </div>

                {/* Distance from start */}
                {route.distanceFromStart !== undefined && (
                  <div className={`${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    <span className={isDark ? 'text-gray-500' : 'text-gray-500'}>Da inizio:</span>
                    <span className="ml-1 font-semibold">{route.distanceFromStart.toFixed(1)} km</span>
                  </div>
                )}
              </div>

              {/* Action Button */}
              <button
                onClick={(e) => {
                  e.stopPropagation() // Prevent triggering preview
                  selectFoundRoute(route)
                }}
                className={`
                  w-full py-2 px-3 rounded-md text-sm font-medium transition-colors
                  ${isDark
                    ? 'bg-blue-600 hover:bg-blue-700 text-white'
                    : 'bg-blue-500 hover:bg-blue-600 text-white'
                  }
                `}
              >
                Usa Questo Percorso
              </button>

              {/* Preview Indicator */}
              {isPreview && (
                <div className={`
                  absolute -left-1 top-1/2 -translate-y-1/2 w-1 h-3/4 rounded-r
                  ${isDark ? 'bg-blue-500' : 'bg-blue-600'}
                `} />
              )}
            </div>
          )
        })}
      </ul>

      {/* Generate New Button */}
      <button
        onClick={generateNewRoute}
        className={`
          w-full py-2.5 px-4 rounded-lg text-sm font-medium transition-colors border-2
          ${isDark
            ? 'border-gray-600 text-gray-300 hover:bg-gray-700 hover:border-gray-500'
            : 'border-gray-300 text-gray-700 hover:bg-gray-100 hover:border-gray-400'
          }
        `}
      >
        🗺️ Nessuno mi piace, genera nuovo percorso
      </button>

      {/* Info Footer */}
      <p className={`text-xs text-center ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
        Percorsi filtrati per sicurezza (solo asfalto) e qualità
      </p>
    </div>
  )
}
