// A private calendar address: which links are accepted, which events fall in the days asked for,
// and the file that opens when the person confirms an event.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { feedUrl, icsForEvent, readingFromFeed, savedCalendarUrl } from '../src/shared/ics'

const today = new Date(2026, 11, 9)

test('only an https address is kept, and webcal becomes https', () => {
  assert.equal(feedUrl('https://calendar.example/basic.ics'), 'https://calendar.example/basic.ics')
  assert.equal(feedUrl('webcal://calendar.example/a.ics'), 'https://calendar.example/a.ics')
  assert.equal(feedUrl('webcals://calendar.example/a.ics'), 'https://calendar.example/a.ics')
  for (const bad of ['', 'http://calendar.example/a.ics', 'file:///tmp/a.ics', 'https://user:pw@calendar.example/a'])
    assert.equal(feedUrl(bad), null, bad)
  assert.equal(savedCalendarUrl('webcal://calendar.example/a.ics'), 'https://calendar.example/a.ics')
  assert.equal(savedCalendarUrl('non è un indirizzo'), 'non è un indirizzo')
})

test('a folded event in the window is read, and one outside it is not', () => {
  const text = [
    'BEGIN:VCALENDAR',
    'BEGIN:VEVENT',
    'DTSTART:20261210T093000',
    'DTEND:20261210T100000',
    'SUMMARY:Dent',
    ' ista',
    'LOCATION:Via Roma',
    'END:VEVENT',
    'BEGIN:VEVENT',
    'DTSTART;VALUE=DATE:20261101',
    'DTEND;VALUE=DATE:20261102',
    'SUMMARY:Vecchio',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n')
  const reading = readingFromFeed(text, 0, 7, today)
  assert.ok('events' in reading)
  if (!('events' in reading)) return
  assert.equal(reading.cut, false)
  assert.equal(reading.events.length, 1)
  assert.deepEqual(reading.events[0], {
    title: 'Dentista',
    start: '2026-12-10 09:30',
    end: '2026-12-10 10:00',
    allDay: false,
    calendar: '',
    location: 'Via Roma'
  })
})

test('a whole day ends the day before the calendar says, and a weekly one repeats inside the window', () => {
  const text = [
    'BEGIN:VEVENT',
    'DTSTART;VALUE=DATE:20261210',
    'DTEND;VALUE=DATE:20261212',
    'SUMMARY:Ferie',
    'RRULE:FREQ=WEEKLY;BYDAY=TH',
    'END:VEVENT'
  ].join('\n')
  const reading = readingFromFeed(text, 0, 14, today)
  assert.ok('events' in reading)
  if (!('events' in reading)) return
  assert.deepEqual(
    reading.events.map((event) => event.start),
    ['2026-12-10', '2026-12-17']
  )
  assert.equal(reading.events[0].end, '2026-12-11')
  assert.equal(reading.events[0].allDay, true)
})

test('the file of a proposal can be read back as the same event', () => {
  const file = icsForEvent({
    title: 'Dentista',
    start: '2026-12-10 09:30',
    end: '2026-12-10 10:00',
    allDay: false,
    location: 'Via Roma'
  })
  assert.match(file, /SUMMARY:Dentista/)
  const reading = readingFromFeed(file, 0, 0, new Date(2026, 11, 10))
  assert.ok('events' in reading && reading.events[0].start === '2026-12-10 09:30')
  const day = icsForEvent({ title: 'Festa', start: '2026-12-24', end: '2026-12-26', allDay: true })
  assert.match(day, /DTSTART;VALUE=DATE:20261224/)
  assert.match(day, /DTEND;VALUE=DATE:20261227/)
})

test('a weekly meeting moved one week keeps its other days, and a cancelled one disappears', () => {
  const text = [
    'BEGIN:VEVENT',
    'UID:standup@example',
    'DTSTART:20261203T080000Z',
    'DTEND:20261203T083000Z',
    'SUMMARY:Standup',
    'RRULE:FREQ=WEEKLY;BYDAY=TH',
    'END:VEVENT',
    // The 10th is moved to the Friday, an hour later.
    'BEGIN:VEVENT',
    'UID:standup@example',
    'RECURRENCE-ID:20261210T080000Z',
    'DTSTART:20261211T090000Z',
    'DTEND:20261211T093000Z',
    'SUMMARY:Standup (moved)',
    'END:VEVENT',
    // The 17th is cancelled.
    'BEGIN:VEVENT',
    'UID:standup@example',
    'RECURRENCE-ID:20261217T080000Z',
    'DTSTART:20261217T080000Z',
    'STATUS:CANCELLED',
    'SUMMARY:Standup',
    'END:VEVENT'
  ].join('\n')
  const reading = readingFromFeed(text, 0, 21, today)
  assert.ok('events' in reading)
  if (!('events' in reading)) return
  const days = reading.events.map((event) => event.start.slice(0, 10))
  assert.deepEqual(days, ['2026-12-11', '2026-12-24'])
  assert.equal(reading.events[0].title, 'Standup (moved)')
})
