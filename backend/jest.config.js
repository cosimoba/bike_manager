/**
 * Jest Configuration for Backend Unit and Integration Tests
 */

export default {
  // Use Node's experimental VM modules for ESM support
  testEnvironment: 'node',

  // Transform ESM modules
  transform: {},

  // File extensions to consider
  moduleFileExtensions: ['js', 'json'],

  // Test match patterns
  testMatch: [
    '**/__tests__/**/*.test.js',
    '**/?(*.)+(spec|test).js'
  ],

  // Coverage configuration
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/**/__tests__/**',
    '!src/index.js' // Exclude server entry point
  ],

  coverageDirectory: 'coverage',

  coverageReporters: ['text', 'lcov', 'html'],

  // Setup files
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],

  // Verbose output
  verbose: true,

  // Timeout for tests (10 seconds)
  testTimeout: 10000,

  // Clear mocks between tests
  clearMocks: true,

  // Reset mocks between tests
  resetMocks: true,

  // Restore mocks between tests
  restoreMocks: true,

  // Module paths
  roots: ['<rootDir>/src'],

  // ESM support


  // Globals for ESM
  globals: {
    'ts-jest': {
      useESM: true
    }
  }
}
