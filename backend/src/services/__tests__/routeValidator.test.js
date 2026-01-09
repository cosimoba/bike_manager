import { validateRoute } from '../routeValidator.js'
import { describe, expect, test } from '@jest/globals'

describe('RouteValidator', () => {
    const mockRoute = {
        id: 'test-1',
        distance: 40,
        coordinates: [
            { lat: 40.0, lng: 17.0 },
            { lat: 40.1, lng: 17.1 }, // Far away point
            { lat: 40.0, lng: 17.001 } // Return close to start (Loop)
        ],
        tags: {
            surface: 'asphalt',
            highway: 'secondary'
        }
    }

    test('validates a perfect loop on asphalt', () => {
        const result = validateRoute(mockRoute)
        expect(result.isValid).toBe(true)
        expect(result.flags.isLoop).toBe(true)
        expect(result.flags.hasUnpavedSections).toBe(false)
    })

    test('rejects unpaved surfaces (gravel)', () => {
        const gravelRoute = {
            ...mockRoute,
            tags: { surface: 'gravel' }
        }
        const result = validateRoute(gravelRoute)
        expect(result.isValid).toBe(false)
        expect(result.reasons).toContain('Contains unpaved surfaces')
    })

    test('rejects tracks if not explicitly paved', () => {
        const trackRoute = {
            ...mockRoute,
            tags: { highway: 'track' } // No surface tag implies potential dirt
        }
        const result = validateRoute(trackRoute)
        expect(result.isValid).toBe(false)
    })

    test('accepts tracks if explicitly paved', () => {
        const pavedTrack = {
            ...mockRoute,
            tags: { highway: 'track', surface: 'asphalt' }
        }
        const result = validateRoute(pavedTrack)
        expect(result.isValid).toBe(true)
    })

    test('detects point-to-point routes', () => {
        const p2pRoute = {
            ...mockRoute,
            coordinates: [
                { lat: 40.0, lng: 17.0 },
                { lat: 40.5, lng: 17.5 } // Ends far away
            ]
        }
        const result = validateRoute(p2pRoute)
        expect(result.flags.isLoop).toBe(false)
    })

    test('rejects short non-loop segments', () => {
        const segment = {
            ...mockRoute,
            distance: 2, // 2km
            coordinates: [
                { lat: 40.0, lng: 17.0 },
                { lat: 40.02, lng: 17.02 }
            ]
        }
        const result = validateRoute(segment)
        expect(result.isValid).toBe(false)
        console.log(result.reasons)
    })
})
