import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { CalendarEvent } from '../src/shared/calendar'
import type { ReminderItem } from '../src/shared/reminders'
import { weekItems, weekSpan } from '../src/shared/week'

/** Wednesday 16 December 2026: the week is Monday 14 to Sunday 20. */
const now = new Date(2026, 11, 16)

const event = (start: string, title: string): CalendarEvent => ({
  title,
  start,
  end: start,
  allDay: !start.includes(' '),
  calendar: 'Casa'
})

const reminder = (due: string, title: string): ReminderItem => ({
  title,
  due,
  list: 'Promemoria',
  late: false
})

test('the week runs from Monday to Sunday', () => {
  const span = weekSpan(now)
  assert.deepEqual(span, {
    first: -2,
    last: 4,
    keys: ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20']
  })
})

test('an event that started earlier still fills the days it covers', () => {
  const trip = event('2026-12-10', 'Mare')
  trip.end = '2026-12-15'
  const night = event('2026-12-16 22:00', 'Treno')
  night.end = '2026-12-17 02:00'
  night.allDay = false
  const midnight = event('2026-12-18 18:00', 'Cena')
  midnight.end = '2026-12-19 00:00'
  midnight.allDay = false
  const meeting = event('2026-12-15 09:00', 'Riunione')
  meeting.end = '2026-12-17 18:00'
  meeting.allDay = false
  const items = weekItems(now, [trip, night, midnight, meeting, event('2026-12-21', 'Dopo')], [])
  assert.deepEqual(
    items.map((item) => `${item.day} ${item.title} ${item.allDay ? 'giorno' : item.time}`),
    [
      '2026-12-14 Mare giorno',
      '2026-12-15 Mare giorno',
      '2026-12-15 Riunione 09:00',
      '2026-12-16 Riunione ',
      '2026-12-16 Treno 22:00',
      '2026-12-17 Treno 02:00',
      '2026-12-17 Riunione 18:00',
      '2026-12-18 Cena 18:00'
    ]
  )
})

test('only this Monday to Sunday is kept', () => {
  const items = weekItems(
    now,
    [event('2026-12-16 10:00', 'Dentista'), event('2026-12-21', 'Dopo')],
    [reminder('2026-12-14 20:00', 'Spazzatura'), reminder('2026-12-01 09:00', 'Vecchio')]
  )
  assert.deepEqual(
    items.map((item) => item.title),
    ['Spazzatura', 'Dentista']
  )
  assert.equal(items[1].time, '10:00')
  assert.equal(items[1].kind, 'event')
})
