// The row of months of a dossier: what goes on it, where, and which month opens by itself.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { ListedDeadline } from '../src/shared/deadlines'
import type { DossierDay } from '../src/shared/dossier'
import { comingMonths, firstMonth, placeIn, timelineOf } from '../src/shared/timeline'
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
  // Both are more than a month away: neither is soon.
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

test('the coming months hold all the projects from today on, each thing with its project', () => {
  const listed = (day: string, projectId: string, project: string): ListedDeadline => ({
    day,
    kind: 'expiry',
    what: 'polizza',
    document: 'polizza.pdf',
    page: 2,
    projectId,
    project,
    mark: `${day} ${projectId}`
  })
  /** A chat with one event added to the Calendar. */
  const talk = (id: string, start: string, more: object) =>
    ({
      id,
      quadernoId: 'casa',
      messages: [{ calendarEvent: { proposal: { title: id, start }, state: 'added' } }],
      ...more
    }) as unknown as Conversation
  const projects = [
    { id: 'casa', nome: 'Casa' },
    { id: 'auto', nome: 'Auto' }
  ]
  const months = comingMonths(
    {
      deadlines: [listed('2027-01-20', 'auto', 'Auto'), listed('2027-12-01', 'casa', 'Casa')],
      chats: [
        { ...chat, quadernoId: 'casa' },
        talk('gone', '2026-12-23 10:00', {}),
        talk('today', '2026-12-24 08:00', { quadernoId: 'deleted' }),
        talk('code', '2027-02-01', { repoId: 'repo' })
      ],
      projects
    },
    NOW
  )
  // ! No month already gone, and not the same month of the year after either.
  assert.deepEqual([months.length, months[0].key, months.at(-1)?.key], [12, '2026-12', '2027-11'])
  assert.deepEqual(
    months.flatMap(({ items }) => items.map(({ day, kind, project }) => [day, kind, project?.name])),
    [
      ['2026-12-24', 'event', undefined],
      ['2027-01-20', 'due', 'Auto'],
      ['2027-01-28', 'event', 'Casa']
    ]
  )
  // An event is soon as a deadline is: today's is, the one of 35 days from now is not.
  assert.deepEqual(
    months.flatMap(({ items }) => items.filter(({ kind }) => kind === 'event').map(({ soon }) => soon)),
    [true, false]
  )
  assert.equal(firstMonth(months, NOW), '2026-12')
  // Only something past in this month, or something too far: there is nothing to open.
  const far = { deadlines: [listed('2027-12-01', 'casa', 'Casa')], chats: [talk('gone', '2026-12-23', {})], projects }
  assert.deepEqual(comingMonths(far, NOW), [])
})
