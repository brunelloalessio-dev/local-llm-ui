// End-to-end checks: `npm run e2e` builds the app and drives it with a fake Ollama.
import { defineConfig } from '@playwright/test'

/**
 * Reads which part of the tests to run from E2E_SHARD, such as «2/3»: GitHub splits them over more machines.
 * A variable and not `npm run e2e -- --shard`, because PowerShell on Windows can lose the `--`,
 * and then every machine would quietly run all the tests.
 *
 * @returns the part, or null to run them all
 */
function shardFromEnv(): { current: number; total: number } | null {
  const text = process.env.E2E_SHARD
  if (!text) return null
  const [, current, total] = /^(\d+)\/(\d+)$/.exec(text) ?? []
  if (!current || !total) throw new Error(`E2E_SHARD must look like 2/3, not «${text}»`)
  return { current: Number(current), total: Number(total) }
}

export default defineConfig({
  testDir: 'e2e',
  // The trials with a real model have their own config and are run by hand.
  testIgnore: 'model/**',
  // One app at a time: each test opens a real window.
  workers: 1,
  shard: shardFromEnv(),
  timeout: 60_000,
  expect: { timeout: 15_000 },
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list'
})
