import assert from 'node:assert/strict'
import { test } from 'node:test'
import { findInDocuments } from '../src/shared/documentFind'
import { PALETTE_DOCUMENT_HITS } from '../src/shared/limits'

const doc = (name: string, text: string, addedAt = 0) => ({ id: name, name, text, addedAt })

test('the words are found whatever their accents, with the page of the first match', () => {
  const [hit] = findInDocuments(
    [{ id: 'casa', documents: [doc('Polizza.pdf', '[pagina 1]\nCondizioni.\n\n[pagina 2]\nLa città paga 250 euro.')] }],
    'CITTA paga'
  )
  assert.deepEqual([hit.projectId, hit.name, hit.page, hit.chapter], ['casa', 'Polizza.pdf', 2, undefined])
  assert.match(hit.snippet, /La città paga 250 euro\./)
  assert.doesNotMatch(hit.snippet, /\[pagina/)
})

test('a book says its chapter, a text without marks has no page, and short words find nothing', () => {
  const projects = [{ id: 'p', documents: [doc('a.epub', '[capitolo 3]\nfaro', 1), doc('b.txt', 'un faro', 2)] }]
  assert.deepEqual(
    findInDocuments(projects, 'faro').map(({ name, page, chapter }) => [name, page, chapter]),
    [
      ['b.txt', null, undefined],
      ['a.epub', 3, true]
    ]
  )
  assert.deepEqual(findInDocuments(projects, 'fa'), [])
})

test('the list stops at its limit', () => {
  const documents = Array.from({ length: PALETTE_DOCUMENT_HITS + 3 }, (_, n) => doc(`${n}.txt`, 'faro'))
  assert.equal(findInDocuments([{ id: 'p', documents }], 'faro').length, PALETTE_DOCUMENT_HITS)
})
