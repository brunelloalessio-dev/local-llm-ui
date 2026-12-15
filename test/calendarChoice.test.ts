// Checks the calendars and reminder lists offered on an event card (`shared/calendarChoice.ts`):
// what is read from the helper, and that only an offered one can be picked.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseCalendarList, pickedCalendar } from '../src/shared/calendarChoice'

const LIST = JSON.stringify({
  calendars: [
    { id: 'A1', title: 'Casa', color: '#1BADF8', default: true },
    { id: 'B2', title: ' Lavoro\nufficio ', color: 'red', default: false },
    { id: '', title: 'Senza id' },
    { id: 'C3', title: '' },
    'rotto'
  ]
})

test('the helper list keeps only entries with an id and a name, and a colour only as #rrggbb', () => {
  assert.deepEqual(parseCalendarList(LIST), [
    { id: 'A1', title: 'Casa', color: '#1BADF8', default: true },
    { id: 'B2', title: 'Lavoro ufficio', color: '', default: false }
  ])
  assert.deepEqual(parseCalendarList('{"calendars":[]}'), [])
  assert.deepEqual(parseCalendarList('{"error":"denied"}'), [])
  assert.deepEqual(parseCalendarList('non json'), [])
})

test('only a calendar the card offered can be picked; anything else means the default', () => {
  const offered = parseCalendarList(LIST)
  assert.equal(pickedCalendar('B2', offered)?.title, 'Lavoro ufficio')
  assert.equal(pickedCalendar('Z9', offered), undefined)
  assert.equal(pickedCalendar('A1', undefined), undefined)
  assert.equal(pickedCalendar(42, offered), undefined)
  assert.equal(pickedCalendar('', offered), undefined)
})
