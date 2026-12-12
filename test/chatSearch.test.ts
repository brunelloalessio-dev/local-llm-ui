import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isSearching, parseChatSearch, passesFilters } from '../src/shared/chatSearch'

test('words and filters are told apart', () => {
  const search = parseChatSearch('Fattura modello:Gemma dopo:2026-12-01 prima:2026-12-10')
  assert.equal(search.words, 'fattura')
  assert.equal(search.model, 'gemma')
  assert.equal(search.after, new Date(2026, 11, 1).getTime())
  assert.equal(search.before, new Date(2026, 11, 11).getTime() - 1)
})

test('a filter that cannot be read stays among the words', () => {
  assert.equal(parseChatSearch('dopo:ieri').words, 'dopo:ieri')
  assert.equal(parseChatSearch('prima:2026-13-40').words, 'prima:2026-13-40')
  assert.equal(isSearching(parseChatSearch('   ')), false)
})

test('chats are filtered by model and day', () => {
  const search = parseChatSearch('modello:qwen dopo:2026-12-05')
  const day = (d: number) => new Date(2026, 11, d, 12).getTime()
  assert.equal(passesFilters(search, { model: 'qwen3.5:9b', updatedAt: day(6) }), true)
  assert.equal(passesFilters(search, { model: 'qwen3.5:9b', updatedAt: day(4) }), false)
  assert.equal(passesFilters(search, { model: 'gemma4', updatedAt: day(6) }), false)
})

test('a colour in the search keeps only the chats with that colour', () => {
  const search = parseChatSearch('fattura etichetta:rosso')
  assert.equal(search.tag, 'red')
  assert.equal(search.words, 'fattura')
  assert.equal(passesFilters(search, { model: 'm', updatedAt: 1, tag: 'red' }), true)
  assert.equal(passesFilters(search, { model: 'm', updatedAt: 1, tag: 'blue' }), false)
  assert.equal(passesFilters(search, { model: 'm', updatedAt: 1 }), false)
})
