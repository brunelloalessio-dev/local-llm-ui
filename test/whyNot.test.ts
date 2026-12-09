// What the checklist lists when something does not work (`shared/whyNot.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { accessReport, whyNot, type WhyInput } from '../src/shared/whyNot'

/** A computer where nothing the row watches is wrong. */
function fine(patch: Partial<WhyInput> = {}): WhyInput {
  return {
    serverOnline: true,
    openai: false,
    portError: '',
    networkKnown: true,
    homeOpen: true,
    homeAddress: 'http://192.168.1.4:8787',
    pythonMissing: false,
    calendarOn: false,
    remindersOn: false,
    calendarUrl: '',
    mac: true,
    access: { calendar: 'ok', reminders: 'ok' },
    ...patch
  }
}

test('a working computer adds no row', () => {
  assert.deepEqual(whyNot(fine()), [])
  // Not asked yet, and the switches are off: nothing to say.
  assert.deepEqual(whyNot(fine({ access: { calendar: 'denied', reminders: 'unknown' } })), [])
  assert.deepEqual(whyNot(fine({ networkKnown: false, homeAddress: null, portError: 'occupata' })), [])
})

test('only what is broken is listed', () => {
  assert.deepEqual(whyNot(fine({ serverOnline: false, pythonMissing: true, homeOpen: false })), [
    'server',
    'network',
    'python'
  ])
  assert.deepEqual(whyNot(fine({ portError: 'La porta è occupata.' })), ['port'])
  assert.deepEqual(whyNot(fine({ homeAddress: null })), ['network'])
  assert.deepEqual(whyNot(fine({ calendarOn: true, access: { calendar: 'denied', reminders: 'ok' } })), ['calendar'])
  assert.deepEqual(whyNot(fine({ remindersOn: true, access: { calendar: 'ok', reminders: 'denied' } })), ['reminders'])
  assert.deepEqual(whyNot(fine({ mac: false, access: null, calendarOn: true, calendarUrl: '' })), ['calendarAddress'])
  assert.deepEqual(whyNot(fine({ mac: false, access: null, calendarOn: true, calendarUrl: 'https://x' })), [])
})

test('an old helper, or a broken line, is not a permission problem', () => {
  assert.equal(accessReport({ error: 'bad-args' }), null)
  assert.equal(accessReport(null), null)
  assert.deepEqual(accessReport({ calendar: 'ok', reminders: 'unknown' }), {
    calendar: 'ok',
    reminders: 'unknown'
  })
})
