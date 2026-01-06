import { useEffect, useState, useRef } from 'react'
import { MapContainer, TileLayer, Polyline, Marker, useMap } from 'react-leaflet'
import { useStore } from '../store/useStore'
import WindIndicator from './WindIndicator'
import ElevationProfile from './ElevationProfile'
import 'leaflet/dist/leaflet.css'

// Fix for default marker icons in React-Leaflet
import L from 'leaflet'
import icon from 'leaflet/dist/images/marker-icon.png'
import iconShadow from 'leaflet/dist/images/marker-shadow.png'

let DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41]
})
L.Marker.prototype.options.icon = DefaultIcon

// Component to recenter map when coordinates change
function MapUpdater({ center }) {
  const map = useMap()

  useEffect(() => {
    if (center) {
      map.setView(center, 13)
    }
  }, [center, map])

  return null
}

function MapPanel() {
  const {
    startCoordinates,
    currentRoute,
    mapType,
    setMapType,
    showElevationProfile,
    toggleElevationProfile,
    theme,
    windInfo
  } = useStore()

  // Default center: Francavilla Fontana
  const defaultCenter = [40.5317, 17.5847]
  const center = startCoordinates ? [startCoordinates.lat, startCoordinates.lng] : defaultCenter

  const tileUrls = {
    street: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    satellite: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
  }

  const routeColor = theme === 'dark' ? '#fbbf24' : '#f59e0b'

  return (
    <div className="relative h-full w-full">
      <MapContainer
        center={center}
        zoom={13}
        className="h-full w-full"
        zoomControl={true}
      >
        <MapUpdater center={startCoordinates ? [startCoordinates.lat, startCoordinates.lng] : null} />

        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url={tileUrls[mapType]}
        />

        {/* Start marker */}
        {startCoordinates && (
          <Marker position={[startCoordinates.lat, startCoordinates.lng]} />
        )}

        {/* Route polyline */}
        {currentRoute?.coordinates && (
          <Polyline
            positions={currentRoute.coordinates.map(c => [c.lat, c.lng])}
            color={routeColor}
            weight={4}
            opacity={0.8}
          />
        )}
      </MapContainer>

      {/* Map Type Toggle */}
      <div className="absolute top-4 right-4 z-[1000] bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden">
        <button
          onClick={() => setMapType('street')}
          className={`px-3 py-2 text-sm ${mapType === 'street' ? 'bg-primary-light dark:bg-primary-dark text-white' : 'text-text-light dark:text-text-dark'}`}
        >
          Mappa
        </button>
        <button
          onClick={() => setMapType('satellite')}
          className={`px-3 py-2 text-sm ${mapType === 'satellite' ? 'bg-primary-light dark:bg-primary-dark text-white' : 'text-text-light dark:text-text-dark'}`}
        >
          Satellite
        </button>
      </div>

      {/* Wind Indicator */}
      {windInfo && (
        <WindIndicator
          direction={windInfo.direction}
          speed={windInfo.speed}
        />
      )}

      {/* Route Info Box */}
      {currentRoute && (
        <div className="absolute top-4 left-4 z-[1000] bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4">
          <div className="flex gap-4 text-sm">
            <div>
              <span className="text-gray-500 dark:text-gray-400">Distanza:</span>
              <span className="ml-1 font-semibold text-text-light dark:text-text-dark">
                {currentRoute.distance.toFixed(1)} km
              </span>
            </div>
            <div>
              <span className="text-gray-500 dark:text-gray-400">Dislivello:</span>
              <span className="ml-1 font-semibold text-text-light dark:text-text-dark">
                {currentRoute.elevation.toFixed(0)} m
              </span>
            </div>
            <div>
              <span className="text-gray-500 dark:text-gray-400">Tempo:</span>
              <span className="ml-1 font-semibold text-text-light dark:text-text-dark">
                {currentRoute.estimatedTime}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Elevation Profile Toggle */}
      {currentRoute && (
        <button
          onClick={toggleElevationProfile}
          className="absolute bottom-4 left-4 z-[1000] bg-white dark:bg-gray-800 rounded-lg shadow-lg px-4 py-2 text-sm text-text-light dark:text-text-dark"
        >
          {showElevationProfile ? 'Nascondi' : 'Mostra'} profilo altimetrico
        </button>
      )}

      {/* Elevation Profile */}
      {currentRoute && showElevationProfile && (
        <ElevationProfile elevationData={currentRoute.elevationProfile} />
      )}
    </div>
  )
}

export default MapPanel
