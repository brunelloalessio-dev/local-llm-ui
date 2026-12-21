// Checks when the hint about the Home Screen comes back after being closed.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { showsHomeHint } from '../src/shared/homeHint'

const now = new Date(2026, 11, 22, 10).getTime()
const DAY = 86_400_000

test('the hint shows until it is closed, and again a month later', () => {
  assert.equal(showsHomeHint(null, now), true)
  assert.equal(showsHomeHint(String(now), now), false)
  assert.equal(showsHomeHint(String(now - 29 * DAY), now), false)
  assert.equal(showsHomeHint(String(now - 30 * DAY), now), true)
})

test('an unreadable date, or one in the future, does not hide it forever', () => {
  assert.equal(showsHomeHint('ieri', now), true)
  assert.equal(showsHomeHint('', now), true)
  assert.equal(showsHomeHint(String(now + 400 * DAY), now), true)
})
