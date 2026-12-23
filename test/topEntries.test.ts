import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readTopEntries, withTopEntry } from '../src/shared/topEntries'

test('who never chose, or has something unreadable, sees the first two', () => {
  for (const saved of [null, '', '{', '{"0":"week"}', '"week"', 'null'])
    assert.deepEqual(readTopEntries(saved), ['morning', 'lists'], String(saved))
})

test('the choice is kept in the order of the sidebar, without names unknown here', () => {
  assert.deepEqual(readTopEntries('["prompts","week","tomorrow",3]'), ['week', 'prompts'])
  assert.deepEqual(readTopEntries('[]'), [])
})

test('an entry goes in sight and back, and the others stay', () => {
  assert.deepEqual(withTopEntry(['morning', 'lists'], 'week', true), ['morning', 'week', 'lists'])
  assert.deepEqual(withTopEntry(['morning', 'lists'], 'morning', false), ['lists'])
  assert.deepEqual(withTopEntry(['lists'], 'lists', true), ['lists'])
})
