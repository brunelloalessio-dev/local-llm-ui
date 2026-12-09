// Free time between appointments: the program works it out, the model only repeats it.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { freeFields, freeTime } from '../src/shared/freeTime'
import type { CalendarEvent } from '../src/shared/calendar'

const morning = new Date(2026, 11, 9, 7, 0)

/** A timed event on the personal calendar. */
function timed(start: string, end: string, title = 'Impegno'): CalendarEvent {
  return { title, start, end, allDay: false, calendar: 'Personale' }
}

/** An all-day event. `end` is the last day, included. */
function whole(start: string, end: string, title: string): CalendarEvent {
  return { title, start, end, allDay: true, calendar: 'Personale' }
}

test('a day with nothing on it is free from 8 to 20', () => {
  const found = freeTime([], 1, 1, false, morning)
  assert.equal(found.skipped, false)
  assert.deepEqual(found.days, [
    { day: '2026-12-10', spans: [{ from: '08:00', to: '20:00' }], full: false, allDay: [] }
  ])
  assert.deepEqual(freeFields(found.days), [{ giorno: '2026-12-10', spazi: ['08:00–20:00'] }])
})

test('gaps between meetings are listed, a short one is left out, and overlaps join', () => {
  const events = [
    timed('2026-12-10 09:00', '2026-12-10 10:00'),
    timed('2026-12-10 10:20', '2026-12-10 11:00'),
    timed('2026-12-10 10:40', '2026-12-10 12:00', 'Si sovrappone')
  ]
  const day = freeTime(events, 1, 1, false, morning).days[0]
  assert.deepEqual(day.spans, [
    { from: '08:00', to: '09:00' },
    { from: '12:00', to: '20:00' }
  ])
})

test('a gap of exactly 30 minutes stays, and one of 29 does not', () => {
  const kept = freeTime(
    [timed('2026-12-10 09:00', '2026-12-10 10:00'), timed('2026-12-10 10:30', '2026-12-10 11:00')],
    1,
    1,
    false,
    morning
  ).days[0]
  assert.deepEqual(
    kept.spans.map((span) => `${span.from}–${span.to}`),
    ['08:00–09:00', '10:00–10:30', '11:00–20:00']
  )
  const dropped = freeTime(
    [timed('2026-12-10 09:00', '2026-12-10 10:00'), timed('2026-12-10 10:29', '2026-12-10 11:00')],
    1,
    1,
    false,
    morning
  ).days[0]
  assert.deepEqual(
    dropped.spans.map((span) => `${span.from}–${span.to}`),
    ['08:00–09:00', '11:00–20:00']
  )
})

test('an event before 8 only blocks from 8, and one after 20 does not block', () => {
  const day = freeTime(
    [timed('2026-12-10 07:00', '2026-12-10 09:00'), timed('2026-12-10 21:00', '2026-12-10 22:00')],
    1,
    1,
    false,
    morning
  ).days[0]
  assert.deepEqual(day.spans, [{ from: '09:00', to: '20:00' }])
})

test('an all-day event takes its days, and the day after stays free', () => {
  const found = freeTime([whole('2026-12-10', '2026-12-11', 'Ferie')], 1, 3, false, morning)
  assert.equal(found.days[0].full, true)
  assert.deepEqual(found.days[0].allDay, ['Ferie'])
  assert.deepEqual(found.days[0].spans, [])
  assert.equal(found.days[1].full, true)
  assert.deepEqual(found.days[2].spans, [{ from: '08:00', to: '20:00' }])
  assert.deepEqual(freeFields(found.days)[0], { giorno: '2026-12-10', spazi: [], tutto_il_giorno: ['Ferie'] })
})

test('today starts from now, a past day keeps the whole window, and late evening has no gap', () => {
  const afternoon = new Date(2026, 11, 9, 17, 0)
  const found = freeTime([], -1, 0, false, afternoon)
  assert.deepEqual(found.days[0].spans, [{ from: '08:00', to: '20:00' }])
  assert.deepEqual(found.days[1].spans, [{ from: '17:00', to: '20:00' }])
  const late = freeTime([], 0, 0, false, new Date(2026, 11, 9, 19, 50))
  assert.deepEqual(late.days[0].spans, [])
  assert.equal(late.days[0].full, false)
})

test('a timed event that crosses midnight fills the window of the days it covers', () => {
  const day = freeTime([timed('2026-12-09 07:00', '2026-12-11 10:00', 'Viaggio')], 1, 1, false, morning).days[0]
  assert.deepEqual(day.spans, [])
  assert.equal(day.full, false)
})

test('a cut reading does not invent free time', () => {
  const found = freeTime([timed('2026-12-10 09:00', '2026-12-10 10:00')], 0, 6, true, morning)
  assert.deepEqual(found, { days: [], skipped: true })
  assert.deepEqual(freeFields(found.days), [])
})
