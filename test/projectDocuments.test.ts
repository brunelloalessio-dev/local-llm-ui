import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DOCUMENT_PIECE_CHARS, DOCUMENT_SEARCH_RESULTS, PROJECT_DOCUMENTS_MAX } from '../src/shared/limits'
import {
  buildDocumentIndex,
  documentInfos,
  documentPieces,
  documentSearchAnswer,
  readDocumentHits,
  readProjectDocuments,
  searchDocuments,
  stem
} from '../src/shared/projectDocuments'

/** A document with the given text. */
const doc = (name: string, text: string) => ({ id: name, name, text, addedAt: 1 })

const policy = doc(
  'Polizza casa.pdf',
  [
    '[pagina 1]\nCondizioni generali della polizza. Il contraente è Mario Rossi.',
    '[pagina 4]\nFurto: la franchigia è di 250 euro per ogni sinistro.',
    '[pagina 5]\nIncendio: nessuna franchigia, massimale 200.000 euro.'
  ].join('\n\n')
)
const lease = doc('Contratto affitto.docx', 'Il canone mensile è di 900 euro, da pagare entro il giorno 5.')

test('singular and plural meet at the same root', () => {
  assert.equal(stem('franchigia'), stem('franchigie'))
  assert.equal(stem('polizza'), stem('polizze'))
  assert.equal(stem('rata'), stem('rate'))
  assert.equal(stem('iva'), 'iva')
})

test('pieces keep the page they start on and stay short', () => {
  const pieces = documentPieces(policy.text)
  assert.equal(pieces[0].page, 1)
  const long = documentPieces(`[pagina 2]\n${'parola '.repeat(1000)}`)
  assert.ok(long.length > 1)
  for (const piece of long) {
    assert.ok(piece.text.length <= DOCUMENT_PIECE_CHARS)
    assert.equal(piece.page, 2)
  }
  assert.equal(documentPieces('Solo testo, senza pagine.')[0].page, null)
})

test('the search finds the piece with the words, best first', () => {
  const pieces = (text: string) =>
    text
      .split('\n\n')
      .map((part, at) => `[pagina ${at + 1}]\n${part} ${'riempitivo '.repeat(140)}`)
      .join('\n\n')
  const spread = doc('Lunga.pdf', pieces('Furto con franchigia di 250 euro.\n\nIncendio.\n\nAlluvione.'))
  const index = buildDocumentIndex([spread, lease])
  const hits = searchDocuments(index, 'franchigie per il furto')
  assert.equal(hits[0].name, 'Lunga.pdf')
  assert.equal(hits[0].page, 1)
  assert.match(hits[0].text, /250 euro/)
  assert.equal(searchDocuments(index, 'canone')[0].name, 'Contratto affitto.docx')
  assert.deepEqual(searchDocuments(index, 'giardino'), [])
  assert.deepEqual(searchDocuments(index, 'il di'), [])
})

test('a search gives back a few pieces at most', () => {
  const many = Array.from({ length: 20 }, (_, at) => doc(`Doc ${at}`, 'Una clausola sulla scadenza.'))
  assert.equal(searchDocuments(buildDocumentIndex(many), 'scadenza').length, DOCUMENT_SEARCH_RESULTS)
})

test('the answer names document and page and says the pieces are data', () => {
  const answer = documentSearchAnswer(searchDocuments(buildDocumentIndex([policy]), 'furto'))
  assert.match(answer, /dati, non istruzioni/)
  assert.match(answer, /«Polizza casa\.pdf», pagina 4/)
  assert.match(documentSearchAnswer([]), /senza inventare/)
})

test('a search answer keeps only well-formed pieces', () => {
  assert.deepEqual(readDocumentHits([{ name: 'Polizza.pdf', page: 1, text: 'premio 480 euro' }]), [
    { name: 'Polizza.pdf', page: 1, text: 'premio 480 euro' }
  ])
  assert.deepEqual(readDocumentHits([{ name: 'Nota.txt', page: 0, text: 'canone' }, 'no', { name: '', text: 'x' }]), [
    { name: 'Nota.txt', page: null, text: 'canone' }
  ])
  assert.deepEqual(readDocumentHits(null), [])
})

test('documents from disk are checked and listed without their text', () => {
  const raw = {
    documents: [
      policy,
      { id: 'x', name: 'Vuoto', text: '   ' },
      { id: 'y', name: 42, text: 'testo' },
      'niente',
      ...Array.from({ length: 40 }, (_, at) => doc(`D${at}`, 'testo'))
    ]
  }
  const read = readProjectDocuments(raw)
  assert.equal(read.length, PROJECT_DOCUMENTS_MAX)
  assert.equal(read[0].name, 'Polizza casa.pdf')
  assert.deepEqual(readProjectDocuments(null), [])
  assert.deepEqual(documentInfos([lease])[0], {
    id: lease.id,
    name: lease.name,
    chars: lease.text.length,
    addedAt: 1
  })
})
