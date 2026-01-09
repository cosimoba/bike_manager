import { describe, expect, test, jest, beforeEach } from '@jest/globals'

// Mock fetch globally
global.fetch = jest.fn()

// ESM Mocking for Strava Service
// Must be done BEFORE importing the module under test
jest.unstable_mockModule('../stravaService.js', () => ({
  findStravaRoutes: jest.fn()
}))

// Dynamic imports are required after unstable_mockModule
const { findExistingRoutes } = await import('../existingRoutesService.js')
const { findStravaRoutes } = await import('../stravaService.js')

describe('existingRoutesService', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    fetch.mockClear()
  })

  test('filters out gravel routes from OSM', async () => {
    // Mock OSM response with one gravel route and one paved route
    const mockOsmResponse = {
      elements: [
        {
          type: 'relation',
          id: 1,
          members: [
            { type: 'way', ref: 101, geometry: [{ lat: 40, lon: 17 }, { lat: 40.1, lon: 17.1 }] }
          ],
          tags: { name: 'Gravel Grinder', surface: 'gravel' }
        },
        {
          type: 'relation',
          id: 2,
          members: [
            { type: 'way', ref: 102, geometry: [{ lat: 40, lon: 17 }, { lat: 40.0, lon: 17.001 }] } // Loop
          ],
          tags: { name: 'Road Loop', surface: 'asphalt' }
        }
      ]
    }

    fetch.mockResolvedValue({
      ok: true,
      json: async () => mockOsmResponse
    })

    findStravaRoutes.mockResolvedValue([])

    const routes = await findExistingRoutes(40, 17, 20)

    // Should only contain the asphalt route
    expect(routes).toHaveLength(1)
    expect(routes[0].name).toBe('Road Loop')
    expect(routes[0].validation.hasUnpavedSections).toBe(false)
  })

  test('integrates Strava authenticated routes', async () => {
    // Mock OSM returning filtering nothing relevant or empty
    // IMPORTANT: findExistingRoutes calls convertOSMRoute which expects members. 
    // If we return empty elements, that's fine.
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ elements: [] })
    })

    // Mock Strava returning a valid route
    findStravaRoutes.mockResolvedValue([
      {
        id: 'strava-1',
        source: 'strava',
        name: 'My Morning Ride',
        distance: 25,
        coordinates: [{ lat: 40, lng: 17 }, { lat: 40, lng: 17.001 }], // Loop-ish
        isValid: true
      }
    ])

    const routes = await findExistingRoutes(41, 18, 20)

    expect(routes).toHaveLength(1)
    expect(routes[0].source).toBe('strava')
    expect(routes[0].name).toBe('My Morning Ride')
  })
})
