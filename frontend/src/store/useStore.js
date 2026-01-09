import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// Helper function to estimate ride time
function estimateTime(distance, elevation) {
  const avgSpeed = 25 - (elevation / 100) // Reduce speed by 1 km/h per 100m elevation
  const hours = distance / Math.max(avgSpeed, 15)
  const h = Math.floor(hours)
  const m = Math.round((hours - h) * 60)
  if (h === 0) return `${m} min`
  if (m === 0) return `${h}h`
  return `${h}h ${m}min`
}

export const useStore = create(
  persist(
    (set, get) => ({
      // Theme
      theme: 'light',
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set((state) => ({ theme: state.theme === 'light' ? 'dark' : 'light' })),

      // Route parameters
      startAddress: '',
      startCoordinates: null, // { lat, lng }
      departureDate: new Date(),
      distance: 40, // km
      elevation: 100, // m

      // Route options
      avoidTraffic: false,
      preferScenic: false,
      avoidNarrow: false,
      includePOI: false,

      // Current route
      currentRoute: null, // { coordinates, distance, elevation, estimatedTime, windInfo }
      isGenerating: false,
      routeError: null,
      waypoints: [], // Array of draggable waypoints { lat, lng }

      // Found routes from external services (OSM, Strava, etc)
      foundRoutes: [], // Array of routes found from external sources
      previewRoute: null, // Route being previewed on map (hover/click)
      showingRouteSelector: false, // Whether route selector UI is visible

      // Saved routes
      savedRoutes: [],

      // Weather/Wind info
      windInfo: null, // { speed, direction, explanation }

      // Map state
      mapType: 'street', // 'street' or 'satellite'
      showElevationProfile: true,

      // Mobile UI state
      isInputPanelCollapsed: false,

      // Actions - Route Parameters
      setStartAddress: (address) => set({ startAddress: address }),
      setStartCoordinates: (coords) => set({ startCoordinates: coords }),
      setDepartureDate: (date) => set({ departureDate: date }),
      setDistance: (distance) => set({ distance }),
      setElevation: (elevation) => set({ elevation }),

      // Actions - Route Options
      setAvoidTraffic: (value) => set({ avoidTraffic: value }),
      setPreferScenic: (value) => set({ preferScenic: value }),
      setAvoidNarrow: (value) => set({ avoidNarrow: value }),
      setIncludePOI: (value) => set({ includePOI: value }),

      // Actions - Route Generation
      setCurrentRoute: (route) => set({ currentRoute: route }),
      setIsGenerating: (value) => set({ isGenerating: value }),
      setRouteError: (error) => set({ routeError: error }),
      clearRoute: () => set({
        currentRoute: null,
        routeError: null,
        windInfo: null,
        waypoints: [],
        foundRoutes: [],
        previewRoute: null,
        showingRouteSelector: false
      }),

      // Actions - Found Routes
      setFoundRoutes: (routes) => set({ foundRoutes: routes, showingRouteSelector: routes.length > 0 }),
      previewFoundRoute: (route) => {
        console.log('🗺️ Setting preview route:', route?.name, 'has coordinates:', !!route?.coordinates, 'count:', route?.coordinates?.length)
        set({ previewRoute: route })
      },
      selectFoundRoute: (route) => {
        const state = get()
        set({
          currentRoute: {
            id: Date.now(),
            coordinates: route.coordinates,
            distance: route.distance,
            elevation: route.elevation || state.elevation,
            estimatedTime: estimateTime(route.distance, route.elevation || state.elevation)
          },
          windInfo: {
            speed: 0,
            direction: 0,
            explanation: `Percorso esistente: ${route.name} (da ${route.source === 'osm' ? 'OpenStreetMap' : 'Strava'})`
          },
          waypoints: [],
          previewRoute: null,
          foundRoutes: [],
          showingRouteSelector: false,
          isGenerating: false
        })
      },
      showRouteSelector: () => set({ showingRouteSelector: true, currentRoute: null, isGenerating: false }),
      clearFoundRoutes: () => set({ foundRoutes: [], previewRoute: null, showingRouteSelector: false }),

      // Actions - Waypoints
      setWaypoints: (waypoints) => set({ waypoints }),
      updateWaypoint: async (index, newPosition) => {
        const state = get()
        const newWaypoints = [...state.waypoints]
        newWaypoints[index] = newPosition
        set({ waypoints: newWaypoints, isGenerating: true })

        // Recalculate route through waypoints
        try {
          const response = await fetch('/api/routes/recalculate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              startLat: state.startCoordinates.lat,
              startLng: state.startCoordinates.lng,
              waypoints: newWaypoints,
              departureDate: state.departureDate.toISOString(),
              options: {
                avoidTraffic: state.avoidTraffic,
                preferScenic: state.preferScenic,
                avoidNarrow: state.avoidNarrow,
                includePOI: state.includePOI
              }
            })
          })

          if (response.ok) {
            const routeData = await response.json()
            set({
              currentRoute: routeData.route,
              windInfo: routeData.windInfo,
              isGenerating: false
            })
          } else {
            set({ isGenerating: false })
          }
        } catch (error) {
          console.error('Error recalculating route:', error)
          set({ isGenerating: false })
        }
      },

      // Actions - Wind Info
      setWindInfo: (info) => set({ windInfo: info }),

      // Actions - Map
      setMapType: (type) => set({ mapType: type }),
      toggleElevationProfile: () => set((state) => ({ showElevationProfile: !state.showElevationProfile })),

      // Actions - Mobile UI
      toggleInputPanel: () => set((state) => ({ isInputPanelCollapsed: !state.isInputPanelCollapsed })),
      setInputPanelCollapsed: (collapsed) => set({ isInputPanelCollapsed: collapsed }),

      // Actions - Saved Routes
      saveRoute: (route) => set((state) => ({
        savedRoutes: [...state.savedRoutes, { ...route, id: Date.now(), createdAt: new Date().toISOString() }]
      })),
      updateRoute: (id, updates) => set((state) => ({
        savedRoutes: state.savedRoutes.map(route =>
          route.id === id ? { ...route, ...updates, updatedAt: new Date().toISOString() } : route
        )
      })),
      deleteRoute: (id) => set((state) => ({
        savedRoutes: state.savedRoutes.filter(route => route.id !== id)
      })),
      loadRoute: (id) => {
        const route = get().savedRoutes.find(r => r.id === id)
        if (route) {
          // Extract waypoints from route coordinates for editing
          const coords = route.coordinates || []
          const waypointIndices = []
          const waypointStep = Math.max(1, Math.floor(coords.length / 5)) // 5 waypoints max
          for (let i = waypointStep; i < coords.length - waypointStep; i += waypointStep) {
            waypointIndices.push(i)
          }
          const waypoints = waypointIndices.map(i => ({ lat: coords[i].lat, lng: coords[i].lng }))

          set({ currentRoute: route, waypoints })
        }
      },

      // Actions - Preferences
      loadPreferences: async () => {
        try {
          const response = await fetch('/api/preferences')
          if (response.ok) {
            const prefs = await response.json()
            const currentState = get()
            // Only apply server preferences for non-theme values
            // Theme is managed locally via localStorage persistence
            set({
              // Keep local theme - don't override from server
              distance: prefs.default_distance || currentState.distance || 40,
              elevation: prefs.default_elevation || currentState.elevation || 100,
              avoidTraffic: prefs.avoid_traffic ?? currentState.avoidTraffic ?? false,
              preferScenic: prefs.prefer_scenic ?? currentState.preferScenic ?? false,
              avoidNarrow: prefs.avoid_narrow ?? currentState.avoidNarrow ?? false,
              includePOI: prefs.include_poi ?? currentState.includePOI ?? false
            })
          }
        } catch (error) {
          console.log('Could not load preferences from server, using local storage')
        }
      },
      savePreferences: async () => {
        const state = get()
        const prefs = {
          theme: state.theme,
          default_distance: state.distance,
          default_elevation: state.elevation,
          avoid_traffic: state.avoidTraffic,
          prefer_scenic: state.preferScenic,
          avoid_narrow: state.avoidNarrow,
          include_poi: state.includePOI
        }
        try {
          await fetch('/api/preferences', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(prefs)
          })
        } catch (error) {
          console.log('Could not save preferences to server')
        }
      },

      // Generate Route Action
      generateRoute: async () => {
        const state = get()

        // Prevent double-click / multiple calls while generating
        if (state.isGenerating) {
          return
        }

        if (!state.startCoordinates) {
          set({ routeError: 'Per favore, inserisci un indirizzo di partenza valido' })
          return
        }

        set({ isGenerating: true, routeError: null })

        try {
          // STEP 1: Try to find existing routes first
          console.log('🔍 Searching for existing cycling routes...')
          const searchResponse = await fetch('/api/routes/search', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              startLat: state.startCoordinates.lat,
              startLng: state.startCoordinates.lng,
              distance: state.distance
            })
          })

          if (searchResponse.ok) {
            const searchData = await searchResponse.json()
            const foundRoutes = searchData.routes || []

            if (foundRoutes.length > 0) {
              // Show all found routes to user for selection
              console.log(`✓ Found ${foundRoutes.length} existing routes, showing selection UI`)

              // Add estimated time to each route
              const routesWithTime = foundRoutes.map(route => ({
                ...route,
                estimatedTime: estimateTime(route.distance, route.elevation || state.elevation)
              }))

              set({
                foundRoutes: routesWithTime,
                showingRouteSelector: true,
                isGenerating: false
              })
              return // Stop here, let user select
            }
          }

          // STEP 2: If no existing routes found, generate new one automatically
          console.log('ℹ No existing routes found, generating new route with algorithm...')
          get().generateNewRoute()
        } catch (error) {
          set({
            routeError: error.message || 'Errore nella generazione del percorso',
            isGenerating: false
          })
        }
      },

      // Generate new route with algorithm (bypass search)
      generateNewRoute: async () => {
        const state = get()

        if (!state.startCoordinates) {
          set({ routeError: 'Per favore, inserisci un indirizzo di partenza valido' })
          return
        }

        // Clear found routes if any
        set({ isGenerating: true, routeError: null, showingRouteSelector: false })

        try {
          console.log('🗺️ Generating new route with algorithm...')
          const response = await fetch('/api/routes/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              startLat: state.startCoordinates.lat,
              startLng: state.startCoordinates.lng,
              distance: state.distance,
              elevation: state.elevation,
              departureDate: state.departureDate.toISOString(),
              options: {
                avoidTraffic: state.avoidTraffic,
                preferScenic: state.preferScenic,
                avoidNarrow: state.avoidNarrow,
                includePOI: state.includePOI
              }
            })
          })

          if (!response.ok) {
            const errorData = await response.json()
            throw new Error(errorData.message || 'Errore nella generazione del percorso')
          }

          const routeData = await response.json()
          // Extract waypoints from route (every 10th point for draggable waypoints)
          const coords = routeData.route.coordinates || []
          const waypointIndices = []
          const waypointStep = Math.max(1, Math.floor(coords.length / 5)) // 5 waypoints max
          for (let i = waypointStep; i < coords.length - waypointStep; i += waypointStep) {
            waypointIndices.push(i)
          }
          const waypoints = waypointIndices.map(i => ({ lat: coords[i].lat, lng: coords[i].lng }))

          set({
            currentRoute: routeData.route,
            windInfo: routeData.windInfo,
            waypoints: waypoints,
            isGenerating: false
          })
        } catch (error) {
          set({
            routeError: error.message || 'Errore nella generazione del percorso',
            isGenerating: false
          })
        }
      }
    }),
    {
      name: 'bike-manager-storage',
      partialize: (state) => ({
        theme: state.theme,
        savedRoutes: state.savedRoutes,
        distance: state.distance,
        elevation: state.elevation,
        avoidTraffic: state.avoidTraffic,
        preferScenic: state.preferScenic,
        avoidNarrow: state.avoidNarrow,
        includePOI: state.includePOI
      })
    }
  )
)
