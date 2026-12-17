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

/**
 * The days an event of a feed falls on, from today on.
 *
 * @param lines - the lines of the feed
 * @param last - the last day asked, counted from today
 * @returns the start days
 */
function daysOf(lines: string[], last: number): string[] {
  const reading = readingFromFeed(lines.join('\n'), 0, last, today)
  return 'events' in reading ? reading.events.map((event) => event.start.slice(0, 10)) : []
}

test('the last Friday of every month', () => {
  const lines = [
    'BEGIN:VEVENT',
    'DTSTART:20261127T180000',
    'SUMMARY:Aperitivo',
    'RRULE:FREQ=MONTHLY;BYDAY=-1FR',
    'END:VEVENT'
  ]
  assert.deepEqual(daysOf(lines, 60), ['2026-12-25', '2027-01-29'])
})

test('days of the month, counted from the end too', () => {
  const lines = [
    'BEGIN:VEVENT',
    'DTSTART;VALUE=DATE:20261115',
    'SUMMARY:Bollette',
    'RRULE:FREQ=MONTHLY;BYMONTHDAY=15,-1',
    'END:VEVENT'
  ]
  assert.deepEqual(daysOf(lines, 40), ['2026-12-15', '2026-12-31', '2027-01-15'])
})

test('the last working day of the month, with BYSETPOS', () => {
  const lines = [
    'BEGIN:VEVENT',
    'DTSTART;VALUE=DATE:20261130',
    'SUMMARY:Chiusura',
    'RRULE:FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1',
    'END:VEVENT'
  ]
  assert.deepEqual(daysOf(lines, 60), ['2026-12-31', '2027-01-29'])
})

test('extra days named with RDATE', () => {
  const lines = ['BEGIN:VEVENT', 'DTSTART:20261210T090000', 'RDATE:20261215T090000', 'SUMMARY:Corso', 'END:VEVENT']
  assert.deepEqual(daysOf(lines, 14), ['2026-12-10', '2026-12-15'])
})

test('a change from this one on ends the old repeat and carries on from the new day', () => {
  const lines = [
    'BEGIN:VEVENT',
    'UID:riunione',
    'DTSTART:20261202T100000',
    'SUMMARY:Riunione',
    'RRULE:FREQ=WEEKLY',
    'END:VEVENT',
    'BEGIN:VEVENT',
    'UID:riunione',
    'RECURRENCE-ID;RANGE=THISANDFUTURE:20261216T100000',
    'DTSTART:20261217T110000',
    'SUMMARY:Riunione',
    'END:VEVENT'
  ]
  assert.deepEqual(daysOf(lines, 21), ['2026-12-09', '2026-12-17', '2026-12-24'])
})

test('a moved happening whose RECURRENCE-ID cannot be read is only itself', () => {
  const lines = [
    'BEGIN:VEVENT',
    'UID:corso',
    'DTSTART:20261209T100000',
    'SUMMARY:Corso',
    'RRULE:FREQ=WEEKLY',
    'END:VEVENT',
    'BEGIN:VEVENT',
    'UID:corso',
    'RECURRENCE-ID:non-una-data',
    'DTSTART:20261211T100000',
    'SUMMARY:Corso',
    'END:VEVENT'
  ]
  assert.deepEqual(daysOf(lines, 7), ['2026-12-09', '2026-12-11', '2026-12-16'])
})

test('a rule part that cannot be read leaves a single event', () => {
  const lines = [
    'BEGIN:VEVENT',
    'DTSTART:20261209T100000',
    'SUMMARY:Strano',
    'RRULE:FREQ=MONTHLY;BYDAY=XX',
    'END:VEVENT'
  ]
  assert.deepEqual(daysOf(lines, 60), ['2026-12-09'])
})

test('rules with parts that cannot be placed stay a single event', () => {
  for (const rule of [
    'FREQ=WEEKLY;BYMONTHDAY=1',
    'FREQ=WEEKLY;BYWEEKNO=2',
    'FREQ=DAILY;BYSETPOS=1',
    'FREQ=WEEKLY;BYDAY=1MO',
    'FREQ=MONTHLY;BYDAY=6MO',
    'FREQ=MONTHLY;BYYEARDAY=1',
    'FREQ=YEARLY;BYWEEKNO=2;WKST=SU',
    'FREQ=MONTHLY;BYMONTH=13'
  ]) {
    const lines = ['BEGIN:VEVENT', 'DTSTART:20261209T100000', 'SUMMARY:Strano', `RRULE:${rule}`, 'END:VEVENT']
    assert.deepEqual(daysOf(lines, 60), ['2026-12-09'], rule)
  }
})

test('a weekly repeat counts its weeks from the day WKST names', () => {
  // Every two weeks on Sunday and Monday, starting on Sunday 6 December 2026.
  const rule = (wkst: string): string[] => [
    'BEGIN:VEVENT',
    'DTSTART:20261206T100000',
    'SUMMARY:Turno',
    `RRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=SU,MO;WKST=${wkst}`,
    'END:VEVENT'
  ]
  // The window starts on 9 December. Weeks from Sunday: 6 and 7 go together, so 20 and 21 are the next pair.
  assert.deepEqual(daysOf(rule('SU'), 20), ['2026-12-20', '2026-12-21'])
  // Weeks from Monday: 6 closes the first week, so the counted ones are 14–20 and 28 on.
  assert.deepEqual(daysOf(rule('MO'), 20), ['2026-12-14', '2026-12-20', '2026-12-28'])
})
