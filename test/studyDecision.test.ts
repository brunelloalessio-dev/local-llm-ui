// Answering a study card: what is remembered on the message, from the new page and from one of before.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { answerCard, dayDeck, markStudy } from '../src/main/studyDecision'
import { createConversation, getConversation, loadStore, saveConversation } from '../src/main/store'
import type { UiMessage } from '../src/shared/types'

const DAY = 24 * 60 * 60 * 1000
const NOW = new Date(2026, 11, 23, 9).getTime()

loadStore()
/** A saved chat with four cards, two of them on the old schedule. @returns its id */
function seeded(): string {
  const chat = createConversation()
  chat.messages.push({
    id: 'deck',
    role: 'assistant',
    content: 'Ecco le schede.',
    studyCards: [0, 1, 2, 3].map((i) => ({ question: `${chat.id} ${i}?`, answer: `${i}` })),
    studyMissed: [1],
    studyDue: [
      { i: 1, step: 0, at: NOW },
      { i: 2, step: 1, at: NOW + 2 * DAY }
    ]
  } as UiMessage)
  saveConversation(chat)
  return chat.id
}
const deck = (id: string) => getConversation(id)!.messages[0]

test('an answered card leaves the old schedule and the others keep theirs', async () => {
  const id = seeded()
  assert.equal(await answerCard(id, 'deck', 1, true, NOW), true)
  assert.deepEqual(deck(id).studyDue, [{ i: 2, step: 1, at: NOW + 2 * DAY }])
  assert.equal(deck(id).studyMissed, undefined)
  assert.deepEqual(
    deck(id).studyPlan?.map(({ i }) => i),
    [1]
  )
  await answerCard(id, 'deck', 3, false, NOW)
  assert.deepEqual(deck(id).studyMissed, [3])
  assert.equal(deck(id).studyPlan?.at(-1)?.due, NOW + DAY)
  for (const wrong of [-1, 4, 1.5, '1', null]) assert.equal(await answerCard(id, 'deck', wrong, true, NOW), false)
  assert.equal(await answerCard(id, 'other', 0, true, NOW), false)
})

test('a card gone over again on the same day keeps the day of its first answer', async () => {
  const id = seeded()
  await answerCard(id, 'deck', 0, false, NOW)
  await answerCard(id, 'deck', 0, true, NOW + 60_000)
  assert.deepEqual(deck(id).studyMissed, [1])
  assert.equal(deck(id).studyPlan?.[0].due, NOW + DAY)
  // The day after it counts.
  await answerCard(id, 'deck', 0, true, NOW + DAY)
  assert.ok((deck(id).studyPlan?.[0].due ?? 0) > NOW + 2 * DAY)
})

test('two answers at the same moment are both kept', async () => {
  const id = seeded()
  await Promise.all([0, 1, 2, 3].map((index) => answerCard(id, 'deck', index, index % 2 === 0, NOW)))
  assert.deepEqual(
    deck(id).studyPlan?.map(({ i }) => i),
    [0, 1, 2, 3]
  )
  assert.deepEqual(deck(id).studyMissed, [1, 3])
  assert.equal(deck(id).studyDue, undefined)
})

test('a page of before sends the list of the missed ones, and what changed counts as an answer', async () => {
  const id = seeded()
  await markStudy(id, 'deck', '1,3', '3')
  assert.deepEqual(deck(id).studyMissed, [1, 3])
  assert.deepEqual(
    deck(id).studyPlan?.map(({ i }) => i),
    [3]
  )
  await markStudy(id, 'deck', '3', '')
  assert.deepEqual(deck(id).studyMissed, [3])
  assert.equal(deck(id).studyDue?.length, 1)
})

test('the deck of today says how long each card would stay away', async () => {
  const id = seeded()
  const mine = (await dayDeck(NOW)).filter(({ conversationId }) => conversationId === id)
  assert.equal(mine[0].index, 1)
  assert.ok(mine.every(({ days }) => Number.isInteger(days) && days >= 1))
})
