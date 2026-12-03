import { defineConfig, devices } from '@playwright/test'

// End-to-end tests: build the app and run it in a headless laptop-sized Chrome (ADR 0001: laptop only).
// Uses a production build (vite preview) on its own port, so it works while the dev server is also running.
export default defineConfig({
  testDir: './e2e',
  use: { baseURL: 'http://localhost:5176', ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 }, timezoneId: 'Europe/Madrid' },
  webServer: {
    command: 'npm run build && npx vite preview --port 5176 --strictPort',
    url: 'http://localhost:5176',
    reuseExistingServer: true,
  },
})
