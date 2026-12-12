// Checks what the model may ask for a timer, and the minutes shown on its card.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { minutesLeft, timerFromArgs } from '../src/shared/timer'

test('a valid request becomes a running timer', () => {
  const parsed = timerFromArgs({ minuti: 30, testo: '  Spegni   il forno ' }, 1000)
  assert.deepEqual(parsed, { timer: { dueAt: 1000 + 30 * 60_000, text: 'Spegni il forno', state: 'running' } })
})

test('the text may be missing, and minutes are rounded', () => {
  const parsed = timerFromArgs({ minuti: '9.6' }, 0)
  assert.ok('timer' in parsed)
  assert.equal(parsed.timer.dueAt, 10 * 60_000)
  assert.equal(parsed.timer.text, '')
})

test('minutes out of range or not a number are refused', () => {
  for (const minuti of [0, -5, 10081, 'presto', null, undefined, NaN]) {
    assert.ok('errore' in timerFromArgs({ minuti }, 0), String(minuti))
  }
})

test('the card never shows zero while the timer runs', () => {
  assert.equal(minutesLeft(1000, 999), 1)
  assert.equal(minutesLeft(60_001, 0), 2)
  assert.equal(minutesLeft(1000, 1000), 0)
})

test('a timer for a week is accepted', () => {
  assert.ok('timer' in timerFromArgs({ minuti: 10080 }, 0))
})
