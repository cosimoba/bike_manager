import { useState } from 'react'
import { useStore } from '../store/useStore'
import AddressInput from './AddressInput'
import DateTimePicker from './DateTimePicker'
import Slider from './Slider'
import RouteOptions from './RouteOptions'
import SavedRoutesList from './SavedRoutesList'
import ThemeToggle from './ThemeToggle'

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
    windInfo
  } = useStore()

  const [isSavingRoute, setIsSavingRoute] = useState(false)

  return (
    <div className="h-full bg-white dark:bg-gray-900 p-4 md:p-6 flex flex-col gap-4 overflow-y-auto">
      {/* Header */}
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

      {/* Error Message */}
      {routeError && (
        <div className="bg-red-100 dark:bg-red-900/30 border border-red-400 dark:border-red-700 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg">
          {routeError}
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
          <h3 className="font-semibold text-text-light dark:text-text-dark mb-2">
            Percorso generato
          </h3>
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
            >
              Salva
            </button>
            <button
              onClick={() => window.open(`/api/routes/${currentRoute.id}/gpx`, '_blank')}
              className="flex-1 btn btn-secondary"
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
