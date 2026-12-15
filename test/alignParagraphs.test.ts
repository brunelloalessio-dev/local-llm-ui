import assert from 'node:assert/strict'
import { test } from 'node:test'
import { alignParagraphs } from '../src/shared/alignParagraphs'

test('pairs paragraphs when the counts match', () => {
  assert.deepEqual(alignParagraphs('Ciao\n\nMondo', 'Hello\n\n\nWorld'), [
    ['Ciao', 'Hello'],
    ['Mondo', 'World']
  ])
})

test('does not pair different counts, single paragraphs or code', () => {
  assert.equal(alignParagraphs('a\n\nb', 'c'), null)
  assert.equal(alignParagraphs('a', 'b'), null)
  assert.equal(alignParagraphs('```\nx\n\ny\n```\n\nz', 'a\n\nb'), null)
})
