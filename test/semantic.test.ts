import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chatEmbeddingText, cosine, rankByMeaning, readEmbeddings } from '../src/shared/semantic'

test('cosine is 1 for the same direction and 0 when it cannot be told', () => {
  assert.equal(Math.round(cosine([1, 2], [2, 4]) * 1000) / 1000, 1)
  assert.equal(cosine([1, 0], [0, 1]), 0)
  assert.equal(cosine([1], [1, 2]), 0)
  assert.equal(cosine([0, 0], [1, 1]), 0)
})

test('the chats are ranked and the far ones are left out', () => {
  const chats = [
    { id: 'far', vector: [0, 1] },
    { id: 'near', vector: [1, 0.1] },
    { id: 'same', vector: [1, 0] }
  ]
  assert.deepEqual(rankByMeaning([1, 0], chats), ['same', 'near'])
})

test('a chat becomes its title and its words, cut', () => {
  const text = chatEmbeddingText({ title: 'Spesa', messages: [{ content: 'latte\n  e pane' }] })
  assert.equal(text, 'Spesa\nlatte e pane')
  assert.equal(chatEmbeddingText({ title: 'x', messages: [{ content: 'a'.repeat(9000) }] }).length, 4000)
})

test('an answer that does not have the right shape is refused', () => {
  assert.deepEqual(readEmbeddings([[1, 2]], 1), [[1, 2]])
  assert.equal(readEmbeddings([[1, 2]], 2), null)
  assert.equal(readEmbeddings([['a']], 1), null)
  assert.equal(readEmbeddings('x', 1), null)
})

test('the name and the start of an attached document stand for the chat', () => {
  const text = chatEmbeddingText({
    title: 'Casa',
    messages: [{ content: 'Guarda', documenti: [{ nome: 'contratto.pdf', testo: 'affitto   mensile di 700 euro' }] }]
  })
  assert.match(text, /contratto\.pdf: affitto mensile di 700 euro/)
})
