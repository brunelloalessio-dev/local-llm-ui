// The memory of the study cards: the old schedule (1, 3 and 7 days) moves to the new one without losing a day, the deck
// of today, and what is read back from a saved message.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { reviewed } from '../src/main/studyScheduler'
import { STUDY_NEW_A_DAY } from '../src/shared/limits'
import { dueCards, memoryOf, studyDueFrom, studyPlanFrom, todayCards } from '../src/shared/studyReview'
import type { Conversation, UiMessage } from '../src/shared/types'

const DAY = 24 * 60 * 60 * 1000
const NOW = new Date(2026, 11, 23, 9).getTime()
/** A deck of `count` cards. */
const deck = (count: number, more: Partial<UiMessage> = {}, name = 'd') =>
  ({
    id: `m-${name}`,
    role: 'assistant',
    content: '',
    studyCards: Array.from({ length: count }, (_, i) => ({ question: `${name}${i}?`, answer: `${name}${i}` })),
    ...more
  }) as UiMessage
const chat = (id: string, messages: UiMessage[], more: Partial<Conversation> = {}) =>
  ({ id, title: id, messages, ...more }) as Conversation

test('every card of the old schedule keeps its day, and a missed one without a day is due now', () => {
  const old = deck(5, {
    studyMissed: [0, 4],
    studyDue: [
      { i: 0, step: 0, at: NOW + DAY },
      { i: 1, step: 1, at: NOW + 2 * DAY },
      { i: 2, step: 2, at: NOW - DAY }
    ]
  })
  assert.deepEqual(
    [0, 1, 2, 4].map((index) => memoryOf(old, index, NOW)?.due),
    [NOW + DAY, NOW + 2 * DAY, NOW - DAY, NOW]
  )
  assert.equal(memoryOf(old, 3, NOW), null)
  assert.deepEqual(dueCards(old, NOW), [2, 4])
  assert.deepEqual(dueCards(old, NOW + 2 * DAY), [0, 1, 2, 4])
  assert.deepEqual(dueCards(undefined, NOW), [])
})

test('a card known goes further each time, one missed is back tomorrow', async () => {
  let memory = await reviewed(0, null, true, NOW)
  const steps: number[] = []
  for (let round = 0; round < 3; round += 1) {
    steps.push(Math.round((memory.due - memory.last) / DAY))
    memory = await reviewed(0, memory, true, memory.due)
  }
  assert.ok(steps[0] >= 1 && steps[1] > steps[0] && steps[2] > steps[1], steps.join(' '))
  const missed = await reviewed(0, memory, false, memory.due)
  assert.equal(missed.due - missed.last, DAY)
  assert.equal(missed.lapses, 1)
  // From the old schedule: known on its day, it goes further than the days it had.
  const old = memoryOf(deck(1, { studyDue: [{ i: 0, step: 1, at: NOW }] }), 0, NOW)
  assert.ok((await reviewed(0, old, true, NOW)).due > NOW + 3 * DAY)
  // A clock put back does not stop the round.
  assert.ok((await reviewed(0, { ...memory, last: NOW + DAY }, true, NOW)).due > NOW)
})

test('the deck of today: due first, the oldest before, then a few new ones, each card once', () => {
  const plan = (i: number, due: number, last = NOW - 5 * DAY) => ({
    i,
    stability: 3,
    difficulty: 5,
    due,
    last,
    reps: 2,
    lapses: 0
  })
  // Later today is today.
  const first = deck(3, { studyPlan: [plan(1, NOW + 60_000), plan(2, NOW - DAY), plan(0, NOW + 3 * DAY)] }, 'a')
  const many = deck(30, {}, 'b')
  const chats = [
    chat('copia', [deck(3, {}, 'a')]),
    chat('storia', [first]),
    chat('lingue', [many]),
    chat('passeggera', [deck(4, {}, 'c')], { temporary: true })
  ]
  const cards = todayCards(chats, NOW)
  assert.deepEqual(
    cards.slice(0, 2).map(({ conversationId, index }) => [conversationId, index]),
    [
      ['storia', 2],
      ['storia', 1]
    ]
  )
  assert.equal(cards.length, 2 + STUDY_NEW_A_DAY)
  assert.ok(cards.slice(2).every(({ conversationId }) => conversationId === 'lingue'))
  // Those begun today are taken from the new ones of the day.
  const begun = { ...many, studyPlan: [{ ...plan(0, NOW + DAY, NOW), reps: 1 }] }
  assert.equal(todayCards([chat('lingue', [begun])], NOW).length, STUDY_NEW_A_DAY - 1)
})

test('a saved memory is read back without bad entries', () => {
  const good = { i: 1, stability: 2.5, difficulty: 5, due: 20, last: 10, reps: 1, lapses: 0 }
  assert.deepEqual(
    studyPlanFrom(
      [good, good, { ...good, i: 9 }, { ...good, i: 0, stability: 0 }, { ...good, i: 2, due: 'x' }, 'x'],
      3
    ),
    [good]
  )
  assert.equal(studyPlanFrom('nope', 3), undefined)
})

test('a saved schedule is read back without bad entries', () => {
  const read = studyDueFrom(
    [
      { i: 1, step: 0, at: 10 },
      { i: 1, step: 1, at: 20 },
      { i: 9, step: 0, at: 10 },
      { i: 0, step: 5, at: 10 },
      { i: 0, step: 0, at: 'x' },
      'x'
    ],
    3
  )
  assert.deepEqual(read, [{ i: 1, step: 0, at: 10 }])
  assert.equal(studyDueFrom('nope', 3), undefined)
})
