import { useState } from 'react'
import { useStore } from '../store/useStore'
import AddressInput from './AddressInput'
import DateTimePicker from './DateTimePicker'
import Slider from './Slider'
import RouteOptions from './RouteOptions'
import SavedRoutesList from './SavedRoutesList'
import ThemeToggle from './ThemeToggle'
import RouteSelector from './RouteSelector'

// Generate GPX XML from route data
function generateGPXContent(route) {
  const name = route.name || 'Percorso Bike Manager'
  const coordinates = route.coordinates || []

  let gpx = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Bike Manager"
  xmlns="http://www.topografix.com/GPX/1/1"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xsi:schemaLocation="http://www.topografix.com/GPX/1/1 http://www.topografix.com/GPX/1/1/gpx.xsd">
  <metadata>
    <name>${name}</name>
    <desc>Percorso ciclabile generato da Bike Manager</desc>
    <author><name>Bike Manager</name></author>
    <time>${new Date().toISOString()}</time>
  </metadata>
  <trk>
    <name>${name}</name>
    <type>Cycling</type>
    <trkseg>
`

  for (const coord of coordinates) {
    gpx += `      <trkpt lat="${coord.lat.toFixed(6)}" lon="${coord.lng.toFixed(6)}">`
    if (coord.elevation !== undefined) {
      gpx += `<ele>${coord.elevation.toFixed(1)}</ele>`
    }
    gpx += `</trkpt>\n`
  }

  gpx += `    </trkseg>
  </trk>
  <rte>
    <name>${name}</name>
    <type>Cycling</type>
`

  for (const coord of coordinates) {
    gpx += `    <rtept lat="${coord.lat.toFixed(6)}" lon="${coord.lng.toFixed(6)}">`
    if (coord.elevation !== undefined) {
      gpx += `<ele>${coord.elevation.toFixed(1)}</ele>`
    }
    gpx += `</rtept>\n`
  }

  gpx += `  </rte>
</gpx>`

  return gpx
}

// Download GPX file
function downloadGPX(route) {
  const gpxContent = generateGPXContent(route)
  const blob = new Blob([gpxContent], { type: 'application/gpx+xml' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  const fileName = (route.name || 'percorso').replace(/[^a-zA-Z0-9]/g, '_') + '.gpx'
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function InputPanel() {
  const {
    distance,
    elevation,
    setDistance,
    setElevation,
    generateRoute,
    isGenerating,
    routeError,
    currentRoute,
    windInfo,
    foundRoutes,
    showRouteSelector
  } = useStore()

  const [isSavingRoute, setIsSavingRoute] = useState(false)

  return (
    <div className="h-full bg-white dark:bg-gray-900 p-4 md:p-6 flex flex-col gap-4 overflow-y-auto">
      {/* Header - hidden on mobile since we have the collapse toggle */}
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-2xl font-bold text-primary-light dark:text-primary-dark">
          🚴 Bike Manager
        </h1>
        <ThemeToggle />
      </div>

      {/* Address Input */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-text-light dark:text-text-dark">
          Indirizzo di partenza
        </label>
        <AddressInput />
      </div>

      {/* Date/Time Picker */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-text-light dark:text-text-dark">
          Data e ora di partenza
        </label>
        <DateTimePicker />
      </div>

      {/* Distance Slider */}
      <div className="space-y-2">
        <Slider
          label="Distanza"
          value={distance}
          onChange={setDistance}
          min={20}
          max={150}
          unit="km"
        />
      </div>

      {/* Elevation Slider */}
      <div className="space-y-2">
        <Slider
          label="Dislivello"
          value={elevation}
          onChange={setElevation}
          min={0}
          max={1000}
          unit="m"
          step={10}
        />
      </div>

      {/* Route Options */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-text-light dark:text-text-dark">
          Opzioni percorso
        </label>
        <RouteOptions />
      </div>

      {/* Generate Button */}
      <button
        onClick={generateRoute}
        disabled={isGenerating}
        className="w-full btn btn-primary py-3 text-lg font-semibold flex items-center justify-center gap-2"
      >
        {isGenerating ? (
          <>
            <div className="spinner" />
            <span>Generazione in corso...</span>
          </>
        ) : (
          'Genera Percorso'
        )}
      </button>

      {/* Route Selector - Shows found routes from external sources */}
      <RouteSelector />

      {/* Error Message */}
      {routeError && (
        <div className="bg-red-100 dark:bg-red-900/30 border border-red-400 dark:border-red-700 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg">
          {routeError}
        </div>
      )}

      {/* Parameter Warnings */}
      {windInfo?.parameterWarning && (
        <div className="bg-amber-100 dark:bg-amber-900/30 border border-amber-400 dark:border-amber-700 text-amber-800 dark:text-amber-300 px-4 py-3 rounded-lg">
          <p className="font-medium mb-2">⚠️ Avviso parametri:</p>
          {windInfo.parameterWarning.warnings.map((warning, index) => (
            <p key={index} className="text-sm mb-1">{warning}</p>
          ))}
          {windInfo.parameterWarning.suggestions.length > 0 && (
            <div className="mt-2 pt-2 border-t border-amber-400/30">
              <p className="font-medium text-sm mb-1">💡 Suggerimenti:</p>
              {windInfo.parameterWarning.suggestions.map((suggestion, index) => (
                <p key={index} className="text-sm">{suggestion.message}</p>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Wind Info */}
      {windInfo && (
        <div className="bg-blue-100 dark:bg-blue-900/30 border border-blue-400 dark:border-blue-700 text-blue-700 dark:text-blue-300 px-4 py-3 rounded-lg">
          <p className="font-medium">Condizioni vento:</p>
          <p>{windInfo.explanation}</p>
        </div>
      )}

      {/* Current Route Info */}
      {currentRoute && !isSavingRoute && (
        <div className="card">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold text-text-light dark:text-text-dark">
              Percorso generato
            </h3>
            {foundRoutes && foundRoutes.length > 0 && (
              <button
                onClick={showRouteSelector}
                className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
              >
                🔙 Altri risultati
              </button>
            )}
          </div>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-primary-light dark:text-primary-dark">
                {currentRoute.distance.toFixed(1)}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">km</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-secondary-light dark:text-secondary-dark">
                {currentRoute.elevation.toFixed(0)}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">m</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-accent-light dark:text-accent-dark">
                {currentRoute.estimatedTime}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">tempo</div>
            </div>
          </div>
          <div className="flex gap-2 mt-4">
            <button
              onClick={() => setIsSavingRoute(true)}
              className="flex-1 btn btn-secondary"
              aria-label="Salva percorso"
            >
              Salva
            </button>
            <button
              onClick={() => downloadGPX(currentRoute)}
              className="flex-1 btn btn-secondary"
              aria-label="Esporta GPX"
            >
              Esporta GPX
            </button>
          </div>
        </div>
      )}

      {/* Saved Routes */}
      <div className="mt-4">
        <SavedRoutesList onSaveRoute={isSavingRoute} onCancelSave={() => setIsSavingRoute(false)} />
      </div>
    </div>
  )
}

export default InputPanel
