// Checks the nearly-full disk logic: the tighter disk, the threshold and one notification a day.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isDiskLow, leastSpace, mayNotify } from '../src/shared/diskSpace'
import { DISK_LOW_BYTES, DISK_NOTICE_EVERY_MS } from '../src/shared/limits'

test('the tighter disk decides, and an unknown one counts for nothing', () => {
  assert.equal(leastSpace([8e9, null, 2e9]), 2e9)
  assert.equal(leastSpace([null, null]), null)
  assert.equal(leastSpace([]), null)
})

test('low means under the limit; unknown is never low', () => {
  assert.equal(isDiskLow(DISK_LOW_BYTES - 1), true)
  assert.equal(isDiskLow(DISK_LOW_BYTES), false)
  assert.equal(isDiskLow(null), false)
  assert.equal(isDiskLow(10, 100), true)
})

test('a notification goes out at most once a day', () => {
  assert.equal(mayNotify(0, 10 * DISK_NOTICE_EVERY_MS), true)
  assert.equal(mayNotify(1000, 1000 + DISK_NOTICE_EVERY_MS - 1), false)
  assert.equal(mayNotify(1000, 1000 + DISK_NOTICE_EVERY_MS), true)
})
