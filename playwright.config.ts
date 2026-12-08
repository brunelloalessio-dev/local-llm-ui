// End-to-end checks: `npm run e2e` builds the app and drives it with a fake Ollama.
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  // One app at a time: each test opens a real window.
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list'
})
