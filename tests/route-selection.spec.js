/**
 * Playwright Test Suite - Route Selection Feature
 * Tests the manual route selection UI from external sources (OSM, Strava)
 */

const { test, expect } = require('@playwright/test');

const BASE_URL = 'http://localhost:5173';
const BACKEND_URL = 'http://localhost:3001';

// Test data
const TEST_ADDRESS = 'Francavilla Fontana, BR';
const TEST_DISTANCE = 50; // km
const TIMEOUT_ROUTE_GENERATION = 15000; // 15 seconds

/**
 * Test Case 1: Display Route Selector When Routes Found
 * TC-RS-001
 */
test('TC-RS-001: RouteSelector appears when routes are found', async ({ page }) => {
  // Navigate to app
  await page.goto(BASE_URL);
  await page.waitForLoadState('networkidle');

  // Fill in address
  const addressInput = page.locator('input[placeholder*="indirizzo"], input[type="text"]').first();
  await addressInput.fill(TEST_ADDRESS);
  await page.waitForTimeout(2000); // Wait for geocoding

  // Select first suggestion if autocomplete appears
  const firstSuggestion = page.locator('.suggestion-item, [role="option"]').first();
  if (await firstSuggestion.isVisible({ timeout: 3000 }).catch(() => false)) {
    await firstSuggestion.click();
    await page.waitForTimeout(1000);
  }

  // Set distance to 50km
  const distanceSlider = page.locator('input[type="range"]').first();
  await distanceSlider.fill(TEST_DISTANCE.toString());
  await page.waitForTimeout(500);

  // Click "Genera Percorso"
  const generateButton = page.locator('button:has-text("Genera Percorso")');
  await expect(generateButton).toBeEnabled();
  await generateButton.click();

  // Optional: Wait for loading spinner (may be too fast to catch)
  await page.waitForTimeout(500);

  // Wait for RouteSelector to appear (or route to be generated)
  await page.waitForTimeout(TIMEOUT_ROUTE_GENERATION);

  // Check if RouteSelector is visible OR route was auto-generated
  const routeSelector = page.locator('text=/Percors[oi] trovat[oi]/i');
  const routeGenerated = page.locator('text=Percorso generato');

  const routeSelectorVisible = await routeSelector.isVisible().catch(() => false);
  const routeGeneratedVisible = await routeGenerated.isVisible().catch(() => false);

  expect(routeSelectorVisible || routeGeneratedVisible).toBeTruthy();

  // If RouteSelector visible, verify it has routes
  if (routeSelectorVisible) {
    await expect(routeSelector).toBeVisible();

    // Verify at least one route card exists
    const routeCards = page.locator('button:has-text("Usa Questo Percorso")');
    await expect(routeCards.first()).toBeVisible();

    // Screenshot for verification
    await page.screenshot({ path: '.playwright-mcp/tc-rs-001-route-selector-visible.png', fullPage: true });
  } else {
    console.log('No routes found, algorithm generated route automatically');
    await page.screenshot({ path: '.playwright-mcp/tc-rs-001-auto-generated.png', fullPage: true });
  }
});

/**
 * Test Case 2: Preview Route on Card Click
 * TC-RS-002
 */
test('TC-RS-002: Preview route appears when clicking card', async ({ page }) => {
  // Setup: Navigate and generate routes
  await page.goto(BASE_URL);
  await page.waitForLoadState('networkidle');

  const addressInput = page.locator('input[placeholder*="indirizzo"], input[type="text"]').first();
  await addressInput.fill(TEST_ADDRESS);
  await page.waitForTimeout(1000);

  const distanceSlider = page.locator('input[type="range"]').first();
  await distanceSlider.fill(TEST_DISTANCE.toString());

  const generateButton = page.locator('button:has-text("Genera Percorso")');
  await generateButton.click();

  await page.waitForTimeout(TIMEOUT_ROUTE_GENERATION);

  // Check if RouteSelector appeared
  const routeSelector = page.locator('text=/Percors[oi] trovat[oi]/i');
  const isVisible = await routeSelector.isVisible().catch(() => false);

  if (!isVisible) {
    test.skip('No routes found, skipping preview test');
    return;
  }

  // Get all route cards
  const routeCards = page.locator('div').filter({ has: page.locator('button:has-text("Usa Questo Percorso")') });
  const count = await routeCards.count();

  expect(count).toBeGreaterThan(0);

  // Click first card (not the button, just the card)
  const firstCard = routeCards.nth(0);
  await firstCard.click({ position: { x: 50, y: 50 } }); // Click on card body, not button

  await page.waitForTimeout(1000); // Wait for preview to render

  // Verify card has blue border (highlight)
  const hasHighlight = await firstCard.evaluate(el => {
    const styles = window.getComputedStyle(el);
    return styles.borderColor.includes('59, 130, 246') || // rgb(59, 130, 246) = blue-500
           el.className.includes('border-blue');
  });

  expect(hasHighlight).toBeTruthy();

  await page.screenshot({ path: '.playwright-mcp/tc-rs-002-preview-first-route.png', fullPage: true });

  // If more than one route, click second and verify change
  if (count > 1) {
    const secondCard = routeCards.nth(1);
    await secondCard.click({ position: { x: 50, y: 50 } });
    await page.waitForTimeout(1000);

    await page.screenshot({ path: '.playwright-mcp/tc-rs-002-preview-second-route.png', fullPage: true });
  }
});

/**
 * Test Case 3: Select Route from List
 * TC-RS-003
 */
test('TC-RS-003: Selecting route sets it as current route', async ({ page }) => {
  // Setup
  await page.goto(BASE_URL);
  await page.waitForLoadState('networkidle');

  const addressInput = page.locator('input[placeholder*="indirizzo"], input[type="text"]').first();
  await addressInput.fill(TEST_ADDRESS);
  await page.waitForTimeout(1000);

  const distanceSlider = page.locator('input[type="range"]').first();
  await distanceSlider.fill(TEST_DISTANCE.toString());

  const generateButton = page.locator('button:has-text("Genera Percorso")');
  await generateButton.click();
  await page.waitForTimeout(TIMEOUT_ROUTE_GENERATION);

  const routeSelector = page.locator('text=/Percors[oi] trovat[oi]/i');
  const isVisible = await routeSelector.isVisible().catch(() => false);

  if (!isVisible) {
    test.skip('No routes found, skipping selection test');
    return;
  }

  // Click "Usa Questo Percorso" on first route
  const firstUseButton = page.locator('button:has-text("Usa Questo Percorso")').first();
  await firstUseButton.click();

  await page.waitForTimeout(2000); // Wait for route to be set

  // Verify RouteSelector is hidden
  await expect(routeSelector).not.toBeVisible();

  // Verify "Percorso generato" box appears
  const routeInfo = page.locator('text=Percorso generato');
  await expect(routeInfo).toBeVisible();

  // Verify Save and Export buttons are visible
  const saveButton = page.locator('button:has-text("Salva")');
  const exportButton = page.locator('button:has-text("Esporta GPX")');

  await expect(saveButton).toBeVisible();
  await expect(exportButton).toBeVisible();

  await page.screenshot({ path: '.playwright-mcp/tc-rs-003-route-selected.png', fullPage: true });
});

/**
 * Test Case 4: Generate New Route When None Match
 * TC-RS-004
 */
test('TC-RS-004: Generate new route button works', async ({ page }) => {
  await page.goto(BASE_URL);
  await page.waitForLoadState('networkidle');

  const addressInput = page.locator('input[placeholder*="indirizzo"], input[type="text"]').first();
  await addressInput.fill(TEST_ADDRESS);
  await page.waitForTimeout(1000);

  const distanceSlider = page.locator('input[type="range"]').first();
  await distanceSlider.fill(TEST_DISTANCE.toString());

  const generateButton = page.locator('button:has-text("Genera Percorso")');
  await generateButton.click();
  await page.waitForTimeout(TIMEOUT_ROUTE_GENERATION);

  const routeSelector = page.locator('text=/Percors[oi] trovat[oi]/i');
  const isVisible = await routeSelector.isVisible().catch(() => false);

  if (!isVisible) {
    test.skip('No routes found, cannot test generate new button');
    return;
  }

  // Scroll to find "Nessuno mi piace" button
  const generateNewButton = page.locator('button:has-text("Nessuno mi piace")');
  await generateNewButton.scrollIntoViewIfNeeded();
  await generateNewButton.click();

  // Wait for loading
  await page.waitForTimeout(TIMEOUT_ROUTE_GENERATION);

  // Verify RouteSelector is hidden
  await expect(routeSelector).not.toBeVisible();

  // Verify route was generated
  const routeInfo = page.locator('text=Percorso generato');
  await expect(routeInfo).toBeVisible();

  await page.screenshot({ path: '.playwright-mcp/tc-rs-004-new-route-generated.png', fullPage: true });
});

/**
 * Test Case 6: Route Card Information Display
 * TC-RS-006
 */
test('TC-RS-006: Route cards display all required information', async ({ page }) => {
  await page.goto(BASE_URL);
  await page.waitForLoadState('networkidle');

  const addressInput = page.locator('input[placeholder*="indirizzo"], input[type="text"]').first();
  await addressInput.fill(TEST_ADDRESS);
  await page.waitForTimeout(1000);

  const distanceSlider = page.locator('input[type="range"]').first();
  await distanceSlider.fill(TEST_DISTANCE.toString());

  const generateButton = page.locator('button:has-text("Genera Percorso")');
  await generateButton.click();
  await page.waitForTimeout(TIMEOUT_ROUTE_GENERATION);

  const routeSelector = page.locator('text=/Percors[oi] trovat[oi]/i');
  const isVisible = await routeSelector.isVisible().catch(() => false);

  if (!isVisible) {
    test.skip('No routes found, cannot verify card information');
    return;
  }

  // Get first route card
  const firstCard = page.locator('div').filter({ has: page.locator('button:has-text("Usa Questo Percorso")') }).first();

  // Verify card contains required elements
  const cardText = await firstCard.textContent();

  // Check for presence of key information
  expect(cardText).toMatch(/km/i); // Distance
  expect(cardText).toMatch(/OpenStreetMap|Strava/i); // Source
  expect(cardText).toMatch(/Usa Questo Percorso/); // Button text

  // Take screenshot of card
  await firstCard.screenshot({ path: '.playwright-mcp/tc-rs-006-route-card-info.png' });
  await page.screenshot({ path: '.playwright-mcp/tc-rs-006-full-list.png', fullPage: true });
});

/**
 * Test Case 8: Dark Mode Compatibility
 * TC-RS-008
 */
test('TC-RS-008: RouteSelector works in dark mode', async ({ page }) => {
  await page.goto(BASE_URL);
  await page.waitForLoadState('networkidle');

  // Toggle dark mode
  const themeToggle = page.locator('button[aria-label*="theme"], button[aria-label*="tema"], button').filter({ hasText: /☀|🌙|☾/ });
  if (await themeToggle.count() > 0) {
    await themeToggle.first().click();
    await page.waitForTimeout(500);
  }

  const addressInput = page.locator('input[placeholder*="indirizzo"], input[type="text"]').first();
  await addressInput.fill(TEST_ADDRESS);
  await page.waitForTimeout(1000);

  const distanceSlider = page.locator('input[type="range"]').first();
  await distanceSlider.fill(TEST_DISTANCE.toString());

  const generateButton = page.locator('button:has-text("Genera Percorso")');
  await generateButton.click();
  await page.waitForTimeout(TIMEOUT_ROUTE_GENERATION);

  const routeSelector = page.locator('text=/Percors[oi] trovat[oi]/i');
  const isVisible = await routeSelector.isVisible().catch(() => false);

  if (!isVisible) {
    test.skip('No routes found, cannot test dark mode');
    return;
  }

  // Verify dark mode styles
  const body = page.locator('body');
  const isDark = await body.evaluate(el => {
    const bg = window.getComputedStyle(el).backgroundColor;
    return el.className.includes('dark') || bg.includes('31, 41, 55'); // Check for dark bg
  });

  expect(isDark).toBeTruthy();

  await page.screenshot({ path: '.playwright-mcp/tc-rs-008-dark-mode.png', fullPage: true });

  // Click a card to test preview in dark mode
  const firstCard = page.locator('div').filter({ has: page.locator('button:has-text("Usa Questo Percorso")') }).first();
  await firstCard.click({ position: { x: 50, y: 50 } });
  await page.waitForTimeout(1000);

  await page.screenshot({ path: '.playwright-mcp/tc-rs-008-dark-mode-preview.png', fullPage: true });
});

/**
 * Test Case 10: Error Handling - Backend Down
 * TC-RS-010
 */
test('TC-RS-010: Shows error when backend is unavailable', async ({ page }) => {
  // Note: This test assumes backend is DOWN
  // In real scenario, we would mock the network or stop backend

  await page.goto(BASE_URL);
  await page.waitForLoadState('networkidle');

  // Mock backend failure
  await page.route('**/api/routes/search', route => route.abort());
  await page.route('**/api/routes/generate', route => route.abort());

  const addressInput = page.locator('input[placeholder*="indirizzo"], input[type="text"]').first();
  await addressInput.fill(TEST_ADDRESS);
  await page.waitForTimeout(1000);

  const distanceSlider = page.locator('input[type="range"]').first();
  await distanceSlider.fill(TEST_DISTANCE.toString());

  const generateButton = page.locator('button:has-text("Genera Percorso")');
  await generateButton.click();

  // Wait for error to appear
  await page.waitForTimeout(5000);

  // Verify error message appears
  const errorMessage = page.locator('text=/errore/i').or(page.locator('.bg-red-100')).or(page.locator('.text-red-700'));
  await expect(errorMessage.first()).toBeVisible({ timeout: 10000 });

  await page.screenshot({ path: '.playwright-mcp/tc-rs-010-backend-error.png', fullPage: true });
});
