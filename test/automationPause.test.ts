// Checks that a pause holds the automations back and that what was missed is not made up for
// (`heldUntil` in `shared/automations.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { heldUntil, nextDueRun, nextRunLabel, type Automation } from '../src/shared/automations'
import { TESTI } from '../src/shared/lingue/index'

process.env.TZ = 'Europe/Rome'

const at = (day: number, hours: number, minutes = 0) => new Date(2026, 11, day, hours, minutes)

/** An automation that is on, every day at 12:30, saved a week before. */
const daily: Automation = {
  id: 'a',
  nome: 'Notizie',
  richiesta: 'Le notizie.',
  ora: '12:30',
  giorni: [0, 1, 2, 3, 4, 5, 6],
  quadernoId: '',
  webSearch: false,
  mode: 'chat',
  attiva: true,
  dal: at(1, 8).getTime()
}

test('nothing starts during a pause, and it starts again on the day it ends', () => {
  const until = at(20, 0).getTime()
  assert.ok(nextDueRun([daily], at(15, 12, 31)))
  assert.equal(nextDueRun(heldUntil([daily], until), at(15, 12, 31)), null)
  assert.equal(nextDueRun(heldUntil([daily], until), at(19, 12, 31)), null)
  assert.ok(nextDueRun(heldUntil([daily], until), at(20, 12, 31)))
})

test('no pause leaves the automations as they are', () => {
  const same = [daily]
  assert.equal(heldUntil(same, 0), same)
})

test('a run just before the end of the pause is not made up for once it is over', () => {
  const late = { ...daily, ora: '23:00' }
  const until = at(20, 0).getTime()
  assert.equal(nextDueRun(heldUntil([late], until), at(20, 0, 5)), null)
  assert.ok(nextDueRun(heldUntil([late], until), at(20, 23, 1)))
})

test('the line of an automation says the first day after the pause', () => {
  const texts = TESTI.it.automations
  const held = heldUntil([daily], at(20, 0).getTime())[0]
  // The 20th is a Sunday, within the week: named by its weekday.
  assert.equal(
    nextRunLabel(held, at(15, 9), texts),
    texts.dayNames[0].charAt(0).toUpperCase() + texts.dayNames[0].slice(1)
  )
})
