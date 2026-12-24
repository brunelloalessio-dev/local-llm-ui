// The row of months of a dossier: what goes on it, where, and which month opens by itself.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { DossierDay } from '../src/shared/dossier'
import { firstMonth, placeIn, timelineOf } from '../src/shared/timeline'
import type { Conversation } from '../src/shared/types'

const NOW = new Date(2026, 11, 24, 9)
const due = (day: string): DossierDay => ({ day, what: 'Bollo', document: 'bollo.pdf', page: 1 })
/** A chat with two events: one added to the Calendar, one only proposed. */
const chat = {
  id: 'chat',
  messages: [
    {
      id: 'a',
      role: 'assistant',
      content: '',
      calendarEvent: { proposal: { title: 'Revisione', start: '2027-01-28 09:00' }, state: 'added' },
      moreEvents: [{ proposal: { title: 'Gomme', start: '2027-01-29' }, state: 'proposed' }]
    }
  ]
} as unknown as Conversation

test('deadlines, added events and documents go in their month, by day, and a proposal does not', () => {
  const months = timelineOf(
    {
      days: [due('2027-01-31'), due('2027-06-09'), due('2020-01-01')],
      documents: [{ name: 'polizza.pdf', addedAt: new Date(2026, 9, 5, 23, 30).getTime() }],
      chats: [chat]
    },
    NOW
  )
  assert.deepEqual([months.length, months[0].key, months.at(-1)?.key], [12, '2026-09', '2027-08'])
  const [october, january, june] = ['2026-10', '2027-01', '2027-06'].map((key) =>
    months.find((month) => month.key === key)!
  )
  assert.deepEqual(
    october.items.map(({ kind, day }) => [kind, day]),
    [['document', '2026-10-05']]
  )
  // Within a month of today the event is soon, the last day of January is not.
  assert.deepEqual(
    january.items.map(({ kind, soon }) => [kind, soon]),
    [
      ['event', false],
      ['due', false]
    ]
  )
  assert.equal(june.items.length, 1)
  assert.equal(january.days, 31)
  assert.equal(firstMonth(months, NOW), '2027-01')
})

test('today is still to come and soon; with only documents no month opens, and an empty project has no row', () => {
  const documents = [{ name: 'a.pdf', addedAt: NOW.getTime() }]
  const today = timelineOf({ days: [due('2026-12-24'), due('2027-01-23')], documents, chats: [] }, NOW)
  assert.equal(firstMonth(today, NOW), '2026-12')
  assert.deepEqual(
    today.flatMap(({ items }) => items.filter(({ kind }) => kind === 'due').map(({ soon }) => soon)),
    [true, true]
  )
  assert.equal(firstMonth(timelineOf({ days: [due('2026-12-23')], documents, chats: [] }, NOW), NOW), '')
  assert.deepEqual(timelineOf({ days: [due('2020-01-01')], documents: [], chats: [] }, NOW), [])
  assert.equal(placeIn('2027-01-16', 31), 0.5)
})
