// Checks the battery readers and when a heavy automation waits for the charger.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DIGEST_ID, MONTH_CLOSE_ID, type Automation } from '../src/shared/automations'
import { isHeavyAutomation, parsePmset, parseWindowsBattery, shouldWaitForCharger } from '../src/shared/battery'

const base: Automation = {
  id: 'a',
  nome: 'A',
  richiesta: 'x',
  ora: '08:00',
  giorni: [1],
  quadernoId: '',
  webSearch: true,
  mode: 'chat',
  attiva: true,
  dal: 0
}
const digest = { ...base, id: DIGEST_ID }

test('pmset: on battery, on the charger, and a Mac without a battery', () => {
  const onBattery =
    "Now drawing from 'Battery Power'\n -InternalBattery-0 (id=4)\t24%; discharging; 1:10 remaining present: true"
  assert.deepEqual(parsePmset(onBattery), { percent: 24, plugged: false })
  const plugged = "Now drawing from 'AC Power'\n -InternalBattery-0 (id=4)\t24%; charging; 1:10 remaining present: true"
  assert.deepEqual(parsePmset(plugged), { percent: 24, plugged: true })
  assert.equal(parsePmset("Now drawing from 'AC Power'\n"), null)
  assert.equal(parsePmset(''), null)
})

test('Windows: charge and status, empty for a PC without a battery', () => {
  assert.deepEqual(parseWindowsBattery('87 1\n'), { percent: 87, plugged: false })
  assert.deepEqual(parseWindowsBattery('40 2'), { percent: 40, plugged: true })
  assert.deepEqual(parseWindowsBattery('9 5'), { percent: 9, plugged: false })
  assert.deepEqual(parseWindowsBattery('15 4'), { percent: 15, plugged: false })
  assert.equal(parseWindowsBattery(''), null)
  assert.equal(parseWindowsBattery('garbage'), null)
})

test('only heavy automations wait, only on a low battery, never without a battery', () => {
  assert.equal(isHeavyAutomation(digest), true)
  assert.equal(isHeavyAutomation({ ...base, id: MONTH_CLOSE_ID }), true)
  assert.equal(isHeavyAutomation({ ...base, folder: '/x' }), true)
  assert.equal(isHeavyAutomation(base), false)
  const low = { percent: 12, plugged: false }
  assert.equal(shouldWaitForCharger(true, digest, low), true)
  assert.equal(shouldWaitForCharger(false, digest, low), false)
  assert.equal(shouldWaitForCharger(true, base, low), false)
  assert.equal(shouldWaitForCharger(true, digest, { percent: 12, plugged: true }), false)
  assert.equal(shouldWaitForCharger(true, digest, { percent: 80, plugged: false }), false)
  assert.equal(shouldWaitForCharger(true, digest, null), false)
})
