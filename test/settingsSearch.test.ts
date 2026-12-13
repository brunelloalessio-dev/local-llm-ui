// Checks how a search in Settings decides which blocks answer it.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { blockMatches, plain } from '../src/renderer/src/components/settings/searchFilter'

test('plain drops accents and case', () => {
  assert.equal(plain('Più è Cifratura'), 'piu e cifratura')
})

test('a block answers when every word is in it, in any order', () => {
  assert.equal(blockMatches('Cifratura delle chat con una frase', 'frase CHAT'), true)
  assert.equal(blockMatches('Cifratura delle chat', 'frase'), false)
})

test('accents do not get in the way', () => {
  assert.equal(blockMatches('Novità e controlli', 'novita'), true)
})

test('an empty query matches everything', () => {
  assert.equal(blockMatches('qualsiasi cosa', '  '), true)
})
