// The trials with a real model on the real app: `npm run prova-app`. ! They turn the model on: ask first.
// Kept out of `npm run e2e`, which never needs one. Made-up data, a temporary folder, Ollama of this computer.
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e/model',
  workers: 1,
  // A big model on a laptop: loading alone can take a minute.
  timeout: 900_000,
  expect: { timeout: 20_000 },
  reporter: 'list',
  outputDir: 'test-results/model'
})
