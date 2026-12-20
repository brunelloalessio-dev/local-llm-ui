// Checks the automation that starts before a Calendar event (`shared/eventAutomation.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dueTime, normalizeAutomation, readyToSave, type Automation } from '../src/shared/automations'
import { eventKey, nextEventRun, withEventDone } from '../src/shared/eventAutomation'
import type { CalendarEvent } from '../src/shared/calendar'

process.env.TZ = 'Europe/Rome'

const at = (hours: number, minutes = 0) => new Date(2026, 11, 17, hours, minutes)
const event = (start: string, title = 'Riunione'): CalendarEvent => ({
  title,
  start,
  end: start,
  allDay: false,
  calendar: 'Lavoro'
})
const automation = (extra: Partial<Automation> = {}): Automation => ({
  id: 'a',
  nome: 'Prima della riunione',
  richiesta: 'Prepara una scheda',
  ora: '12:30',
  giorni: [0, 1, 2, 3, 4, 5, 6],
  quadernoId: '',
  webSearch: false,
  mode: 'chat',
  attiva: true,
  dal: at(8).getTime(),
  beforeEvent: 15,
  ...extra
})

test('it starts inside the lead time and not before or after the event', () => {
  const events = [event('2026-12-17 15:00')]
  assert.equal(nextEventRun([automation()], events, at(14, 44)), null)
  const run = nextEventRun([automation()], events, at(14, 46))
  assert.equal(run?.event?.title, 'Riunione')
  assert.equal(run?.previsto.getTime(), at(14, 45).getTime())
  assert.equal(nextEventRun([automation()], events, at(15, 1)), null)
})

test('an event already prepared for, an all-day one and a switched-off automation are left out', () => {
  const events = [event('2026-12-17 15:00')]
  const done = automation({ eventsDone: [eventKey(events[0])] })
  assert.equal(nextEventRun([done], events, at(14, 50)), null)
  assert.equal(nextEventRun([automation({ attiva: false })], events, at(14, 50)), null)
  assert.equal(nextEventRun([automation()], [{ ...events[0], start: '2026-12-17', allDay: true }], at(14, 50)), null)
})

test('the nearest event wins and the time schedule ignores these automations', () => {
  const events = [event('2026-12-17 15:10', 'Dopo'), event('2026-12-17 15:00', 'Prima')]
  assert.equal(nextEventRun([automation()], events, at(14, 55))?.event?.title, 'Prima')
  assert.equal(dueTime(automation({ ora: '14:00' }), at(14, 30)), null)
})

test('the lead time is checked, and the list of events done belongs to the computer', () => {
  const row = { ...automation(), beforeEvent: 7 }
  assert.equal(normalizeAutomation(row)?.beforeEvent, undefined)
  assert.equal(normalizeAutomation(automation())?.beforeEvent, 15)
  const saved = readyToSave(automation({ eventsDone: ['x'] }), automation({ eventsDone: ['y'] }), at(9))
  assert.deepEqual(saved.eventsDone, ['y'])
  assert.equal(withEventDone(['a', 'b'], 'a').join(), 'b,a')
})
