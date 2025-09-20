import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    testTimeout: 30000, // 30s timeout for browser tests
    hookTimeout: 30000,
    teardownTimeout: 30000,
    globals: true,
    include: [
      '**/*.test.ts',
      '**/*.test.js',
      '**/*.spec.ts',
      '**/*.spec.js'
    ],
    exclude: [
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**'
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'coverage/**',
        'dist/**',
        '**/node_modules/**',
        '**/*.test.ts',
        '**/*.spec.ts'
      ]
    },
    // Allow sequential test execution for resource-intensive browser tests
    sequence: {
      concurrent: false
    },
    // Increase memory limits for Playwright tests
    pool: 'threads',
    poolOptions: {
      threads: {
        singleThread: true // Run sandbox tests in single thread to avoid resource conflicts
      }
    }
  },
  // Resolve paths for TypeScript imports
  resolve: {
    alias: {
      '@': new URL('../src', import.meta.url).pathname
    }
  }
});