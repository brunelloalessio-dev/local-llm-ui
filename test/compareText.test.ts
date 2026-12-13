// Comparing two documents: a page on one line is cut into sentences, and places of change are counted.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compareDocuments } from '../src/shared/compareText'

test('a changed sentence inside a long line is one change, and equal texts have none', () => {
  const before = 'Contratto di prova. Il prezzo è 1.200 euro. Si paga a fine mese.'
  const after = 'Contratto di prova. Il prezzo è 1.350 euro. Si paga a fine mese.'
  const result = compareDocuments(before, after)
  assert.equal(result.changes, 1)
  assert.match(result.diff, /-2\tIl prezzo è 1\.200 euro\./)
  assert.match(result.diff, /\+2\tIl prezzo è 1\.350 euro\./)
  assert.equal(compareDocuments(before, before).changes, 0)
})

test('long documents are still compared, and the count includes the changes past the rows shown', () => {
  const lines = Array.from({ length: 2500 }, (_, index) => `Riga ${index}.`)
  const changed = lines.map((line, index) => (index === 10 || index === 2400 ? `${line} nuova` : line))
  assert.equal(compareDocuments(lines.join('\n'), changed.join('\n')).changes, 2)
})
