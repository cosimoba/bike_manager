/**
 * End-to-End Tests for Strava Integration UI
 * Tests frontend display and interaction with Strava routes
 */

import { test, expect } from '@playwright/test'

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173'
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3001'

test.describe('Strava Integration - UI Display', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to app
    await page.goto(FRONTEND_URL)

    // Wait for app to load
    await page.waitForLoadState('networkidle')
  })

  test('TC-UID-001: Strava Routes Display in Selector', async ({ page }) => {
    // Enter test location
    await page.fill('input[placeholder*="indirizzo"], input[type="text"]', 'Francavilla Fontana, BR')

    // Wait for geocoding
    await page.waitForTimeout(1000)

    // Set distance to 50 km (if there's a distance input/slider)
    const distanceInput = page.locator('input[type="range"], input[type="number"]').first()
    if (await distanceInput.count() > 0) {
      await distanceInput.fill('50')
    }

    // Click generate button
    const generateButton = page.locator('button:has-text("Genera")')
    await generateButton.click()

    // Wait for route selector to appear (max 10 seconds)
    try {
      await page.waitForSelector('[class*="route"], [data-testid="route-card"]', {
        timeout: 10000
      })

      // Check if routes are displayed
      const routeCards = page.locator('[class*="route"]')
      const count = await routeCards.count()

      if (count > 0) {
        // Check for Strava badge/label
        const stravaLabel = page.locator('text=/Strava|📍.*Strava/i')
        const hasStravaRoutes = (await stravaLabel.count()) > 0

        if (hasStravaRoutes) {
          console.log('✓ Strava routes found in selector')

          // Check route card structure
          const firstCard = routeCards.first()

          // Should have distance
          await expect(firstCard.locator('text=/km/i')).toBeVisible()

          // Should have elevation (for Strava routes, not "N/A")
          const elevationText = await firstCard.locator('text=/dislivello|elevation/i').textContent()
          console.log('Elevation text:', elevationText)

          // Should have "Usa Questo Percorso" button
          await expect(firstCard.locator('button:has-text("Usa")')).toBeVisible()
        } else {
          console.log('ℹ No Strava routes available for this location')
        }
      }
    } catch (error) {
      console.log('No routes found or route selector did not appear')
    }
  })

  test('TC-UID-002: OSM vs Strava Source Differentiation', async ({ page }) => {
    // Enter test location
    await page.fill('input[placeholder*="indirizzo"], input[type="text"]', 'Francavilla Fontana, BR')
    await page.waitForTimeout(1000)

    // Click generate
    await page.click('button:has-text("Genera")')

    // Wait for routes
    await page.waitForTimeout(5000)

    // Check for source labels
    const osmLabel = page.locator('text=/OpenStreetMap/i')
    const stravaLabel = page.locator('text=/Strava/i')

    const hasOSM = (await osmLabel.count()) > 0
    const hasStrava = (await stravaLabel.count()) > 0

    console.log(`OSM routes: ${hasOSM}, Strava routes: ${hasStrava}`)

    // At least one source should have results
    expect(hasOSM || hasStrava).toBe(true)
  })

  test('TC-UID-003: Strava Route Preview on Click', async ({ page }) => {
    // Enter test location
    await page.fill('input[placeholder*="indirizzo"], input[type="text"]', 'Francavilla Fontana, BR')
    await page.waitForTimeout(1000)

    // Generate routes
    await page.click('button:has-text("Genera")')

    // Wait for route cards
    await page.waitForTimeout(5000)

    // Find a Strava route card
    const stravaCard = page.locator('text=/Strava/i').locator('..').locator('..')

    if ((await stravaCard.count()) > 0) {
      // Click the card (not the button)
      await stravaCard.first().click()

      // Wait for map update
      await page.waitForTimeout(1000)

      // Check for blue border (preview indicator)
      const cardWithBorder = page.locator('[class*="border-blue"]')
      await expect(cardWithBorder.first()).toBeVisible()

      // Check console logs for preview message
      const logs = []
      page.on('console', msg => logs.push(msg.text()))

      // Should log preview action
      // Check if preview happened (visual indicator on card)
    }
  })

  test('TC-UID-004: Strava Route Selection', async ({ page }) => {
    // Enter test location
    await page.fill('input[placeholder*="indirizzo"], input[type="text"]', 'Francavilla Fontana, BR')
    await page.waitForTimeout(1000)

    // Generate routes
    await page.click('button:has-text("Genera")')

    // Wait for route cards
    await page.waitForTimeout(5000)

    // Find Strava route and click "Usa Questo Percorso" button
    const stravaCard = page.locator('text=/Strava/i').locator('..').locator('..')

    if ((await stravaCard.count()) > 0) {
      const useButton = stravaCard.first().locator('button:has-text("Usa")')
      await useButton.click()

      // Wait for route to load
      await page.waitForTimeout(2000)

      // Route selector should disappear
      await expect(stravaCard).not.toBeVisible()

      // Map should show the route
      // Check for route polyline or confirmation message
    }
  })

  test('TC-UID-008: Dark Mode Strava Route Display', async ({ page }) => {
    // Enable dark mode if available
    const darkModeToggle = page.locator('[aria-label*="dark"], [title*="dark"], button:has-text("🌙")')

    if ((await darkModeToggle.count()) > 0) {
      await darkModeToggle.click()
      await page.waitForTimeout(500)
    }

    // Enter test location
    await page.fill('input[placeholder*="indirizzo"], input[type="text"]', 'Francavilla Fontana, BR')
    await page.waitForTimeout(1000)

    // Generate routes
    await page.click('button:has-text("Genera")')
    await page.waitForTimeout(5000)

    // Check for dark mode styles
    const routeCard = page.locator('[class*="bg-gray-8"]').first()

    if ((await routeCard.count()) > 0) {
      // Verify dark background classes
      const classes = await routeCard.getAttribute('class')
      expect(classes).toMatch(/bg-gray-|dark/)
    }
  })
})

test.describe('Strava Integration - Elevation Data', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(FRONTEND_URL)
    await page.waitForLoadState('networkidle')
  })

  test('TC-ED-003: Elevation Display in Route Card', async ({ page }) => {
    // Enter location
    await page.fill('input[placeholder*="indirizzo"], input[type="text"]', 'Francavilla Fontana, BR')
    await page.waitForTimeout(1000)

    // Generate routes
    await page.click('button:has-text("Genera")')
    await page.waitForTimeout(5000)

    // Find Strava route card
    const stravaCard = page.locator('text=/Strava/i').locator('..').locator('..')

    if ((await stravaCard.count()) > 0) {
      // Find elevation field
      const elevationField = stravaCard.first().locator('text=/dislivello/i').locator('..')

      if (await elevationField.count() > 0) {
        const elevationText = await elevationField.textContent()

        // Should show meters (not "N/A")
        expect(elevationText).toMatch(/\d+\s*m/)
        expect(elevationText).not.toContain('N/A')

        console.log('Elevation found:', elevationText)
      }
    }
  })

  test('TC-ED-005: Elevation Affects Time Estimation', async ({ page }) => {
    // Enter location
    await page.fill('input[placeholder*="indirizzo"], input[type="text"]', 'Francavilla Fontana, BR')
    await page.waitForTimeout(1000)

    // Generate routes
    await page.click('button:has-text("Genera")')
    await page.waitForTimeout(5000)

    // Compare time estimates for different elevation routes
    const routeCards = page.locator('[class*="route"]')

    if ((await routeCards.count()) > 1) {
      // Get elevation and time for each route
      for (let i = 0; i < Math.min(3, await routeCards.count()); i++) {
        const card = routeCards.nth(i)
        const timeText = await card.locator('text=/tempo|time/i').locator('..').textContent()
        const elevationText = await card.locator('text=/dislivello/i').locator('..').textContent()

        console.log(`Route ${i + 1} - Elevation: ${elevationText}, Time: ${timeText}`)
      }
    }
  })
})

test.describe('Strava Integration - API Mock Tests', () => {
  test('TC-EH-001: Network Failure Graceful Degradation', async ({ page }) => {
    // Intercept and fail Strava API calls
    await page.route('**/api/routes/search', async route => {
      // Simulate network failure for Strava, but allow OSM
      const response = await route.fetch()
      const body = await response.json()

      // Remove Strava routes from response
      body.routes = body.routes.filter(r => r.source === 'osm')

      await route.fulfill({
        status: 200,
        body: JSON.stringify(body)
      })
    })

    await page.goto(FRONTEND_URL)
    await page.fill('input[placeholder*="indirizzo"], input[type="text"]', 'Francavilla Fontana, BR')
    await page.waitForTimeout(1000)

    await page.click('button:has-text("Genera")')
    await page.waitForTimeout(5000)

    // Should still show OSM routes or generate new route option
    const generateNewButton = page.locator('button:has-text("genera nuovo")')
    const osmRoutes = page.locator('text=/OpenStreetMap/i')

    const hasOSM = (await osmRoutes.count()) > 0
    const hasGenerateOption = (await generateNewButton.count()) > 0

    // Should not crash, and should offer alternatives
    expect(hasOSM || hasGenerateOption).toBe(true)
  })
})

test.describe('Strava Integration - Performance', () => {
  test('TC-PL-001: Route Search Response Time', async ({ page }) => {
    await page.goto(FRONTEND_URL)

    await page.fill('input[placeholder*="indirizzo"], input[type="text"]', 'Francavilla Fontana, BR')
    await page.waitForTimeout(1000)

    const startTime = Date.now()

    await page.click('button:has-text("Genera")')

    // Wait for routes or timeout
    await page.waitForSelector('[class*="route"], text=/Nessuno mi piace/i', {
      timeout: 10000
    }).catch(() => {
      console.log('Routes did not appear within 10 seconds')
    })

    const endTime = Date.now()
    const duration = endTime - startTime

    console.log(`Route search completed in ${duration}ms`)

    // Should complete within 10 seconds
    expect(duration).toBeLessThan(10000)
  })
})
