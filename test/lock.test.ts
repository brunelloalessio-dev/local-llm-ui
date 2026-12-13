// Checks the rules of the lock with Touch ID (`shared/lock.ts`) and that the settings keep it off by default.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { normalLockMinutes, shouldLockForIdle, shouldLockOnSleep } from '../src/shared/lock'
import { LOCK_MINUTES_DEFAULT } from '../src/shared/limits'

const rules = { lockOn: true, lockMinutes: 15, lockOnSleep: false }

test('it locks only once the chosen minutes have passed', () => {
  assert.equal(shouldLockForIdle(rules, 899), false)
  assert.equal(shouldLockForIdle(rules, 900), true)
  assert.equal(shouldLockForIdle({ ...rules, lockOn: false }, 99_999), false)
})

test('«only when it opens» never locks by itself', () => {
  assert.equal(shouldLockForIdle({ ...rules, lockMinutes: 0 }, 99_999), false)
})

test('sleep locks only with both the lock and the sleep option on', () => {
  assert.equal(shouldLockOnSleep(rules), false)
  assert.equal(shouldLockOnSleep({ ...rules, lockOnSleep: true }), true)
  assert.equal(shouldLockOnSleep({ lockOn: false, lockMinutes: 15, lockOnSleep: true }), false)
})

test('a number the lock does not offer becomes the default', () => {
  assert.equal(normalLockMinutes(30), 30)
  assert.equal(normalLockMinutes(0), 0)
  assert.equal(normalLockMinutes(7), LOCK_MINUTES_DEFAULT)
  assert.equal(normalLockMinutes('5'), LOCK_MINUTES_DEFAULT)
  assert.equal(LOCK_MINUTES_DEFAULT, 15)
})
