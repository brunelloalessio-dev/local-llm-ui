// Checks the spaced review of study cards: 1, 3 and 7 days, and what is read back from a saved message.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dueCards, nextSchedule, studyDueFrom } from '../src/shared/studyReview'

const DAY = 24 * 60 * 60 * 1000

test('a missed card comes back after 1, then 3, then 7 days, then is done', () => {
  let schedule = nextSchedule([], [], [2], 0)
  assert.deepEqual(schedule, [{ i: 2, step: 0, at: DAY }])
  schedule = nextSchedule(schedule, [2], [], DAY)
  assert.deepEqual(schedule, [{ i: 2, step: 1, at: DAY + 3 * DAY }])
  schedule = nextSchedule(schedule, [], [], 5 * DAY)
  assert.deepEqual(schedule, [{ i: 2, step: 1, at: 4 * DAY }])
})

test('walking the whole ladder removes the card, a new miss starts again', () => {
  // Known at step 0 is only possible once it left the missed list, so the ladder is walked by hand.
  let schedule = nextSchedule([], [], [1], 0)
  schedule = nextSchedule(schedule, [1], [], DAY)
  schedule = nextSchedule(schedule, [1], [], 5 * DAY)
  assert.deepEqual(schedule, [{ i: 1, step: 2, at: 5 * DAY + 7 * DAY }])
  assert.deepEqual(nextSchedule(schedule, [1], [], 13 * DAY), [])
  assert.deepEqual(nextSchedule(schedule, [], [1], 6 * DAY), [{ i: 1, step: 0, at: 7 * DAY }])
})

test('a card that was never scheduled is left alone, and only the due ones are listed', () => {
  assert.deepEqual(nextSchedule([], [4], [], 0), [])
  const schedule = [
    { i: 0, step: 0, at: 100 },
    { i: 3, step: 1, at: 900 }
  ]
  assert.deepEqual(dueCards(schedule, 500), [0])
  assert.deepEqual(dueCards(undefined, 500), [])
})

test('a card missed again, or missed before this version, restarts at one day', () => {
  const late = [{ i: 1, step: 0, at: 10 }]
  assert.deepEqual(nextSchedule(late, [1], [1], 5 * DAY, 1), [{ i: 1, step: 0, at: 6 * DAY }])
  assert.deepEqual(nextSchedule([], [3], [3], 0, 3), [{ i: 3, step: 0, at: DAY }])
  // Another card answered: the one not looked at is not moved.
  assert.deepEqual(nextSchedule(late, [1, 2], [1, 2], 5 * DAY, 2), [
    { i: 1, step: 0, at: 10 },
    { i: 2, step: 0, at: 6 * DAY }
  ])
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
