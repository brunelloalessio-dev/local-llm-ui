// The day of the exam: the unseen cards are shared over the days before the eve, and the eve brings back all.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { daysToExam, todayCards } from '../src/shared/studyReview'
import type { Conversation } from '../src/shared/types'

const NOW = new Date(2026, 11, 24, 10).getTime()
const DAY = 24 * 60 * 60 * 1000
/** A chat with forty cards, the first `seen` of them answered two days ago and not due for a month. */
const chat = (examDay?: string, seen = 0): Conversation =>
  ({
    id: 'c',
    title: 'Storia',
    examDay,
    messages: [
      {
        id: 'm',
        studyCards: Array.from({ length: 40 }, (_, at) => ({ question: `q${at}`, answer: `a${at}` })),
        studyPlan: Array.from({ length: seen }, (_, i) => ({
          i,
          stability: 30,
          difficulty: 5,
          due: NOW + 30 * DAY,
          last: NOW - 2 * DAY,
          reps: 2,
          lapses: 0
        }))
      }
    ]
  }) as unknown as Conversation

test('the days left, and nothing once it has passed', () => {
  assert.equal(daysToExam({ examDay: '2026-12-29' }, NOW), 5)
  assert.equal(daysToExam({ examDay: '2026-12-23' }, NOW), null)
})

test('the unseen cards are shared over the days before the eve', () => {
  // Four days of study, then the eve: ten a day.
  assert.equal(todayCards([chat('2026-12-29')], NOW).length, 10)
  assert.equal(todayCards([chat('2026-12-26')], NOW).length, 40)
})

test('the eve brings back all of them, and after the exam it is as before', () => {
  assert.equal(todayCards([chat('2026-12-25', 30)], NOW).length, 40)
  assert.equal(todayCards([chat('2026-12-20', 30)], NOW).length, todayCards([chat(undefined, 30)], NOW).length)
})

test('with the same cards in two chats, the one with the exam counts', () => {
  const copy = { ...chat('2026-12-26'), id: 'copy' }
  assert.ok(todayCards([chat(), copy], NOW).every((card) => card.conversationId === 'copy'))
})
