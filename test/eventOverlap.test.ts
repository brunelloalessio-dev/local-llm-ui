// Checks which appointments an event card says it overlaps (`shared/eventOverlap.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { CalendarEvent } from '../src/shared/calendar'
import type { EventProposal } from '../src/shared/calendarEvent'
import { dayOffset, overlapsOf } from '../src/shared/eventOverlap'

process.env.TZ = 'Europe/Rome'

/** A timed appointment already in the calendar. */
const busy = (title: string, start: string, end: string, allDay = false): CalendarEvent => ({
  title,
  start,
  end,
  allDay,
  calendar: 'Casa'
})

const dentist: EventProposal = {
  title: 'Dentista',
  start: '2026-12-17 10:00',
  end: '2026-12-17 11:00',
  allDay: false
}

test('only the timed appointments that share some time are named, earliest first', () => {
  const found = overlapsOf(dentist, [
    busy('Pranzo', '2026-12-17 10:45', '2026-12-17 12:00'),
    busy('Riunione', '2026-12-17 09:30', '2026-12-17 10:30'),
    busy('Caffè', '2026-12-17 11:00', '2026-12-17 11:15'),
    busy('Colazione', '2026-12-17 09:00', '2026-12-17 10:00'),
    busy('Compleanno di Anna', '2026-12-17', '2026-12-17', true)
  ])
  assert.deepEqual(found, [
    { title: 'Riunione', from: '09:30', to: '10:30' },
    { title: 'Pranzo', from: '10:45', to: '12:00' }
  ])
})

test('an appointment across midnight shows its other day, and at most three are named', () => {
  const night = overlapsOf({ ...dentist, start: '2026-12-17 00:30', end: '2026-12-17 01:00' }, [
    busy('Viaggio', '2026-12-16 22:00', '2026-12-17 06:00')
  ])
  assert.deepEqual(night, [{ title: 'Viaggio', from: '2026-12-16', to: '06:00' }])
  const many = Array.from({ length: 5 }, (_, i) => busy(`R${i}`, '2026-12-17 10:00', '2026-12-17 10:30'))
  assert.equal(overlapsOf(dentist, many).length, 3)
})

test('all-day events and reminders never overlap', () => {
  const allDay = { ...dentist, allDay: true, start: '2026-12-17', end: '2026-12-17' }
  assert.deepEqual(overlapsOf(allDay, [busy('Riunione', '2026-12-17 09:30', '2026-12-17 10:30')]), [])
  assert.deepEqual(overlapsOf({ ...dentist, reminder: true }, [busy('R', '2026-12-17 10:00', '2026-12-17 10:30')]), [])
})

test('the day is counted from today as the helper counts it, also across a clock change', () => {
  assert.equal(dayOffset(dentist, new Date(2026, 11, 15, 23, 59)), 2)
  assert.equal(dayOffset(dentist, new Date(2026, 11, 17, 0, 1)), 0)
  assert.equal(dayOffset({ start: '2027-03-29 10:00' }, new Date(2027, 2, 27, 12)), 2)
  assert.equal(dayOffset(dentist, new Date(2026, 11, 18)), -1)
})
