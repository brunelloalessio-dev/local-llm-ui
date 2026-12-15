import assert from 'node:assert/strict'
import { test } from 'node:test'
import { studyCardsFrom, studyMissedFrom } from '../src/shared/studyCards'

test('saved cards keep both sides and drop the rest', () => {
  const cards = studyCardsFrom([
    { question: 'Uno?', answer: '1' },
    { question: '  ', answer: 'vuota' },
    { question: 'Due?', answer: '2' }
  ])
  assert.deepEqual(cards, [
    { question: 'Uno?', answer: '1' },
    { question: 'Due?', answer: '2' }
  ])
  assert.equal(studyCardsFrom(null), undefined)
})

test('the missed cards are indexes of the deck, and a text list is read too', () => {
  assert.deepEqual(studyMissedFrom('0,2,2,9', 3), [0, 2])
  assert.deepEqual(studyMissedFrom([1, 1, -1, 4], 3), [1])
  assert.equal(studyMissedFrom('', 3), undefined)
  assert.equal(studyMissedFrom('no', 3), undefined)
})
