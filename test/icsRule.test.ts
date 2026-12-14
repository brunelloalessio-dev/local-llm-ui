// The rarer repeat rules of a private calendar: days and weeks of the year, weekdays counted in the
// whole year, days of the month in a daily repeat, positions in a week, and a counted repeat split in two.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readingFromFeed } from '../src/shared/ics'

const today = new Date(2026, 11, 9)

/**
 * The start days of the events of one repeating event, from today to `last` days on.
 *
 * @param rule - the RRULE value
 * @param last - the last day, counted from today
 * @param start - the DTSTART value
 * @returns the days, as yyyy-mm-dd
 */
function daysOf(rule: string, last: number, start = '20261209T100000'): string[] {
  const text = ['BEGIN:VEVENT', `DTSTART:${start}`, 'SUMMARY:Prova', `RRULE:${rule}`, 'END:VEVENT'].join('\n')
  const reading = readingFromFeed(text, 0, last, today)
  return 'events' in reading ? reading.events.map((event) => event.start.slice(0, 10)) : []
}

test('a daily repeat with days of the month lands only on those days', () => {
  assert.deepEqual(daysOf('FREQ=DAILY;BYMONTHDAY=1,-1', 60), ['2026-12-31', '2027-01-01', '2027-01-31', '2027-02-01'])
})

test('days of the year, also counted from its end', () => {
  assert.deepEqual(daysOf('FREQ=YEARLY;BYYEARDAY=1,-1', 60), ['2026-12-31', '2027-01-01'])
})

test('ISO weeks: Monday of week 1 and of the last week', () => {
  assert.deepEqual(daysOf('FREQ=YEARLY;BYWEEKNO=1,-1;BYDAY=MO', 60), ['2026-12-28', '2027-01-04'])
  // With no day named, the weekday the repeat started on (a Wednesday).
  assert.deepEqual(daysOf('FREQ=YEARLY;BYWEEKNO=2', 60), ['2027-01-13'])
})

test('weekdays counted in the whole year', () => {
  assert.deepEqual(daysOf('FREQ=YEARLY;BYDAY=20MO', 200), ['2027-05-17'])
  assert.deepEqual(daysOf('FREQ=YEARLY;BYDAY=-1FR', 30), ['2026-12-25'])
  assert.deepEqual(daysOf('FREQ=YEARLY;BYDAY=MO', 14), ['2026-12-14', '2026-12-21'])
  // The last working day of the year.
  assert.deepEqual(daysOf('FREQ=YEARLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1', 30), ['2026-12-31'])
})

test('a position inside each week: the last working day', () => {
  assert.deepEqual(daysOf('FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1', 14), ['2026-12-11', '2026-12-18'])
})

test('a counted repeat changed from one happening on keeps only the times it had left', () => {
  const lines = [
    'BEGIN:VEVENT',
    'UID:corso',
    'DTSTART:20261202T100000',
    'SUMMARY:Corso',
    'RRULE:FREQ=WEEKLY;COUNT=4',
    'END:VEVENT',
    'BEGIN:VEVENT',
    'UID:corso',
    'RECURRENCE-ID;RANGE=THISANDFUTURE:20261216T100000',
    'DTSTART:20261217T110000',
    'SUMMARY:Corso',
    'END:VEVENT'
  ]
  const reading = readingFromFeed(lines.join('\n'), 0, 40, today)
  const days = 'events' in reading ? reading.events.map((event) => event.start.slice(0, 10)) : []
  assert.deepEqual(days, ['2026-12-09', '2026-12-17', '2026-12-24'])
})

test('a yearly repeat with a day of the month and no month lands in every month', () => {
  assert.deepEqual(daysOf('FREQ=YEARLY;BYMONTHDAY=15', 70, '20261115T100000'), [
    '2026-12-15',
    '2027-01-15',
    '2027-02-15'
  ])
})
