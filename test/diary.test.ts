// The diary: its pages inside the documents of a project, and what the search of the project finds of them.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  diarySpan,
  diaryText,
  foundPages,
  pagesIn,
  pageText,
  rebased,
  withAdded,
  withChanged,
  yearTexts
} from '../src/shared/diary'
import { DOCUMENT_PIECE_CHARS } from '../src/shared/limits'
import { buildDocumentIndex, documentPieces, readDocumentHits, searchDocuments } from '../src/shared/projectDocuments'

const PAGES = [
  { day: '2026-12-23', text: 'Cena da Marta.\nHa portato il panettone.' },
  { day: '2026-11-02', text: 'Chiuso il preventivo del tetto.' }
]

test('the pages come back as they were written, whatever is in them', () => {
  const text = diaryText(PAGES, 'it-IT')
  assert.match(text, /^\[2026-11-02, lunedì 2 novembre 2026\] Chiuso/)
  assert.deepEqual(pagesIn(text).reverse(), PAGES)
  // An empty line would divide a page in two, and one of them would have no day.
  const tricky = pageText('Prima riga.  \n\n\n[2020-01-01] non è una pagina\r\n')
  assert.equal(tricky, 'Prima riga.\n[2020-01-01] non è una pagina')
  assert.deepEqual(pagesIn(diaryText([{ day: '2026-12-24', text: tricky }], 'it-IT')), [
    { day: '2026-12-24', text: tricky }
  ])
  assert.deepEqual(pagesIn('Un documento qualunque.\n\n[2026-13-40] Giorno che non c’è'), [])
})

test('a second time goes under the first, and an empty page goes away', () => {
  const more = withAdded(PAGES, '2026-12-23', 'Poi a letto.')
  assert.equal(more[0].text, 'Cena da Marta.\nHa portato il panettone.\nPoi a letto.')
  assert.equal(withAdded(PAGES, '2026-12-24', 'Vigilia.')[0].day, '2026-12-24')
  assert.deepEqual(withChanged(PAGES, '2026-12-23', '  '), [PAGES[1]])
})

test('a page is found by its words, without accents, and by its month', () => {
  assert.deepEqual(foundPages(PAGES, 'marta PANETTONE', 'it-IT'), [PAGES[0]])
  assert.deepEqual(foundPages(PAGES, 'novembre', 'it-IT'), [PAGES[1]])
  assert.deepEqual(foundPages(PAGES, 'tetto marta', 'it-IT'), [])
  assert.equal(foundPages(PAGES, ' ', 'it-IT').length, 2)
})

test('the search of the project says the day, also from the second half of a long page', () => {
  const long = `${'Oggi ho sistemato il garage e buttato le scatole vecchie. '.repeat(40)}Alla fine ho visto Giulia.`
  const text = diaryText([...PAGES, { day: '2026-12-24', text: long }], 'it-IT')
  const pieces = documentPieces(text)
  assert.ok(pieces.length > 2)
  assert.ok(pieces.every((piece) => /^\[\d{4}-\d{2}-\d{2}, /.test(piece.text)))
  const index = buildDocumentIndex([{ id: 'a', name: 'Diario 2026', text, addedAt: 0 }])
  assert.match(searchDocuments(index, 'quando ho visto Giulia?')[0].text, /^\[2026-12-24, giovedì 24 dicembre 2026\]/)
})

test('the months go from the first page to today, and never past it', () => {
  assert.deepEqual(diarySpan(PAGES, '2026-12-24'), { from: '2026-11-02', to: '2026-12-24' })
  assert.deepEqual(diarySpan([], '2026-12-24'), { from: '2026-12-24', to: '2026-12-24' })
  // A page written by a clock that was ahead does not move the start after the end.
  assert.deepEqual(diarySpan([{ day: '2027-03-01', text: 'x' }], '2026-12-24'), {
    from: '2026-12-24',
    to: '2026-12-24'
  })
})

test('a page never looks like a book, and every part of a long one can be read by the model', () => {
  assert.equal(
    pageText('[capitolo 2] del romanzo\nletto [pagina 3] e [pagina 4\n[x] fatto'),
    '(capitolo 2) del romanzo\nletto (pagina 3) e (pagina 4\n[x] fatto'
  )
  const day = '2026-12-24'
  // Without spaces every part is as long as it can be.
  const pieces = documentPieces(diaryText([{ day, text: 'a'.repeat(6000) }], 'it-IT'))
  const hits = pieces.map((piece) => ({ ...piece, name: 'Diario 2026' }))
  assert.ok(pieces.every(({ text }) => text.startsWith(`[${day}, `) && text.length <= DOCUMENT_PIECE_CHARS))
  assert.equal(readDocumentHits(hits).length, hits.length)
})

test('a year is cut between the pages, never inside one', () => {
  const texts = yearTexts(PAGES, 'it-IT', 100)
  assert.equal(texts.length, 2)
  assert.deepEqual(texts.flatMap(pagesIn).reverse(), PAGES)
  assert.equal(yearTexts(PAGES, 'it-IT').length, 1)
})

test('what is added to a page while it is being corrected comes into the box', () => {
  assert.equal(rebased('Cena da Marta.', 'Cena', 'Cena'), 'Cena da Marta.')
  assert.equal(rebased('Cena da Marta.', 'Cena', 'Cena\nPoi a letto.'), 'Cena da Marta.\nPoi a letto.')
  assert.equal(rebased('Cena da Marta.', 'Cena', 'Tutt’altro'), 'Cena da Marta.\nTutt’altro')
})
