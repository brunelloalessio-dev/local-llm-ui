// When the monthly tidy of the base note is due, and how the saved moment is kept.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { clampSettings } from '../src/main/storage/settings'
import { NOTE_TIDY_DAYS } from '../src/shared/limits'
import { noteTidyDue, noteTidyStarted } from '../src/shared/noteTidy'
import { receivedSettings } from '../src/shared/requests'

const DAY = 24 * 60 * 60 * 1000
const now = 1_700_000_000_000
const short = 'a\nb'
const long = 'a\nb\nc'

test('the notice waits for three lines, then a month after it was offered', () => {
  assert.equal(noteTidyDue(short, undefined, now), false)
  assert.equal(noteTidyDue(long, undefined, now), true)
  assert.equal(noteTidyDue(long, now, now), false)
  assert.equal(noteTidyDue(long, now - (NOTE_TIDY_DAYS - 1) * DAY, now), false)
  assert.equal(noteTidyDue(long, now - NOTE_TIDY_DAYS * DAY, now), true)
})

test('the clock starts when a short note first becomes long enough', () => {
  assert.equal(noteTidyStarted(short, long, undefined, now), now)
  assert.equal(noteTidyStarted(long, `${long}\nd`, undefined, now), undefined)
  assert.equal(noteTidyStarted(short, long, now - DAY, now), undefined)
  assert.equal(noteTidyStarted('', short, undefined, now), undefined)
})

test('the saved moment is kept, and a date far ahead does not silence the notice', () => {
  assert.equal(Object.hasOwn(clampSettings(undefined), 'noteTidyAt'), false)
  assert.equal(clampSettings({ noteTidyAt: now }).noteTidyAt, now)
  assert.equal(Object.hasOwn(clampSettings({ noteTidyAt: 0 }), 'noteTidyAt'), false)
  assert.equal(Object.hasOwn(clampSettings({ noteTidyAt: -1 }), 'noteTidyAt'), false)
  const capped = clampSettings({ noteTidyAt: 9e15 }).noteTidyAt ?? 0
  assert.ok(capped <= Date.now() + DAY)
  assert.ok(capped >= Date.now() - 5_000)
  assert.deepEqual(receivedSettings({ noteTidyAt: now }), { noteTidyAt: now })
  assert.deepEqual(receivedSettings({ noteTidyAt: 0 }), {})
  assert.deepEqual(receivedSettings({ noteTidyAt: 'ieri' }), {})
})
