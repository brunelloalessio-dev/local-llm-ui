// Finding words in the text of a document (`shared/findText.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { findAll } from '../src/shared/findText'

/** The pieces found, as they are written in the text. */
const found = (text: string, query: string, most?: number) =>
  findAll(text, query, most).map(({ start, end }) => text.slice(start, end))

test('capitals and accents do not matter, and the place is the one in the text', () => {
  assert.deepEqual(found('La città è bella. Le CITTÀ, la citta.', 'citta'), ['città', 'CITTÀ', 'citta'])
  assert.deepEqual(found('perche no', 'PERCHÉ'), ['perche'])
  // One letter that takes two places when folded does not move what comes after.
  assert.deepEqual(found('İstanbul e la città', 'città'), ['città'])
})

test('a space of the query matches a new line, and signs are plain characters', () => {
  assert.deepEqual(found('totale\n  da pagare', 'totale da pagare'), ['totale\n  da pagare'])
  assert.deepEqual(found('costa 12.50 (IVA) e 12x50', '12.50 (iva)'), ['12.50 (IVA)'])
})

test('nothing to look for finds nothing, and there is a most', () => {
  assert.deepEqual(found('uno due', '  '), [])
  assert.equal(found('a'.repeat(50), 'a', 10).length, 10)
})
