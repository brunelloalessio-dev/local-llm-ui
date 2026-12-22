// Checks what the model may ask for a timer, and the minutes shown on its card.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cancelTimer, startTimer } from '../src/main/timers'
import { createConversation, getConversation } from '../src/main/store'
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

test('a timer started by hand from a recipe stands in the chat like one of the model', () => {
  const chat = createConversation()
  assert.equal(startTimer(chat.id, 18, 'Risotto: cuoci il riso'), 'ok')
  const saved = getConversation(chat.id)!
  const last = saved.messages.at(-1)!
  assert.equal(last.role, 'assistant')
  assert.match(last.content, /18 minuti.*cuoci il riso/s)
  assert.equal(last.timer?.state, 'running')
  assert.ok(Math.abs(last.timer!.dueAt - Date.now() - 18 * 60_000) < 5000)
  // The model knows it too.
  assert.match(String(saved.transcript.at(-1)?.content), /18 minuti/)
  assert.equal(startTimer(chat.id, 0, 'x'), 'wrong')
  assert.equal(startTimer('no', 5, 'x'), 'wrong')
  assert.equal(cancelTimer(chat.id, last.id), true)
})
