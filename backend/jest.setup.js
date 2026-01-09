/**
 * Jest Setup File
 * Runs before all tests
 */

import { jest } from '@jest/globals'

// Set test environment variables
process.env.NODE_ENV = 'test'
process.env.STRAVA_CLIENT_ID = process.env.STRAVA_CLIENT_ID || 'test_client_id'
process.env.STRAVA_CLIENT_SECRET = process.env.STRAVA_CLIENT_SECRET || 'test_client_secret'
process.env.STRAVA_ACCESS_TOKEN = process.env.STRAVA_ACCESS_TOKEN || 'test_access_token'
process.env.STRAVA_REFRESH_TOKEN = process.env.STRAVA_REFRESH_TOKEN || 'test_refresh_token'

// Suppress console logs in tests unless needed


// Global test timeout
jest.setTimeout(10000)
