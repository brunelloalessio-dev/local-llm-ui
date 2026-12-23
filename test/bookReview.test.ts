// The review of a book: its chapters (`shared/bookChapters.ts`), and what of the model's answer is kept
// (`shared/bookReview.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chaptersOf, hasChapters, outlineChapters, type OutlineNode } from '../src/shared/bookChapters'
import {
  chapterKey,
  chapterOfToday,
  joinedReview,
  mapSource,
  reviewPart,
  reviewsFrom,
  type ReviewChapter
} from '../src/shared/bookReview'
import { readProjectDocuments } from '../src/shared/projectDocuments'

const long = 'Parole di riempimento per fare lungo il capitolo. '.repeat(12)

test('a book has the chapters Fioca marked, with their titles, without the index and the almost empty ones', () => {
  const text =
    'Libro: «Storia».\nCapitoli: 1) La crisi; 2) Napoleone, 3) no; 3) Parte seconda; 4) Indice\n\n' +
    `[capitolo 1]\nLa crisi\n${long}\n\n[capitolo 2]\nNapoleone\n${long}\n\n[capitolo 3]\nParte seconda\n\n[capitolo 4]\nIndice\n${long}`
  assert.deepEqual(
    chaptersOf({ text }).map(({ title, from }) => [from, title]),
    [
      [1, 'La crisi'],
      [2, 'Napoleone, 3) no']
    ]
  )
  assert.equal(hasChapters({ text }), true)
})

test('a PDF is cut at its table of contents, and two chapters on one page share it', () => {
  const text = [1, 2, 3, 4].map((page) => `[pagina ${page}]\nPagina ${page}. ${long}`).join('\n\n')
  const outline = [
    { title: 'Uno', page: 1 },
    { title: 'Due', page: 3 },
    { title: 'Tre', page: 3 }
  ]
  const chapters = chaptersOf({ text, outline })
  assert.deepEqual(
    chapters.map(({ title, from, text }) => [
      title,
      from,
      [...text.matchAll(/\[pagina (\d)\]/g)].map(([, page]) => page)
    ]),
    [
      ['Uno', 1, ['1', '2']],
      ['Due', 3, ['3']],
      ['Tre', 3, ['3', '4']]
    ]
  )
  assert.equal(hasChapters({ text }), false)
  assert.deepEqual(chaptersOf({ text }), [])
})

test('the table of contents of a PDF is read inside a single heading, and lines that point nowhere are dropped', () => {
  const line = (title: string, page: number, items: OutlineNode[] = []): OutlineNode => ({ title, page, items })
  const tree = [line('Il libro', 1, [line('Uno', 2), line('Fuori', 0), line('Due', 9, [line('Due punto uno', 10)])])]
  assert.deepEqual(outlineChapters(tree), [
    { title: 'Uno', page: 2 },
    { title: 'Due', page: 9 }
  ])
})

const CHAPTER =
  '[pagina 7]\nNel 1815 le potenze si riunirono a Vienna per ridare ordine all’Europa.\n\n' +
  '[pagina 8]\nIl principio di legittimità riportò sul trono i vecchi sovrani, ma non dappertutto.'

test('what is not in the chapter is dropped: a line, a number, a card, an idea of the map', () => {
  const part = reviewPart(
    JSON.stringify({
      righe: [
        { testo: 'Nel 1815 le potenze si incontrano a Vienna.', parole: 'le potenze si riunirono a Vienna' },
        { testo: 'Nel 1814 le potenze si incontrano a Vienna.', parole: 'le potenze si riunirono a Vienna' },
        { testo: 'Napoleone fuggì dall’Elba.', parole: 'Napoleone fuggì dall’isola d’Elba' }
      ],
      schede: [
        { domanda: 'Quale principio?', risposta: 'La legittimità', parole: 'Il principio di legittimità riportò' },
        { domanda: 'Chi era Metternich?', risposta: 'Un ministro', parole: 'il ministro Metternich' }
      ],
      mappa: [
        { da: 'Potenze a Vienna', a: 'Legittimità' },
        { da: 'Legittimità', a: 'Santa Alleanza' },
        { da: 'Legittimità', a: 'legittimità' }
      ]
    }),
    CHAPTER
  )
  assert.deepEqual(part?.lines, [
    { text: 'Nel 1815 le potenze si incontrano a Vienna.', quote: 'le potenze si riunirono a Vienna', page: 7 }
  ])
  assert.deepEqual(part?.cards, [{ question: 'Quale principio?', answer: 'La legittimità' }])
  assert.deepEqual(part?.links, [['Potenze a Vienna', 'Legittimità']])
  assert.equal(reviewPart('non lo so', CHAPTER), null)
})

test('the number of a page is not a number of the chapter', () => {
  const raw = JSON.stringify({
    righe: [{ testo: 'Si riunirono in 7 potenze.', parole: 'le potenze si riunirono a Vienna' }],
    schede: [],
    mappa: []
  })
  assert.deepEqual(reviewPart(raw, CHAPTER)?.lines, [])
})

test('a chapter read in parts keeps lines from its start to its end, each once', () => {
  const line = (text: string) => ({ text, quote: text, page: null })
  const parts = [0, 1, 2].map((part) => ({
    lines: Array.from({ length: 5 }, (_, index) => line(`Parte ${part} riga ${index}`)),
    links: [['Uno', 'Due']] as [string, string][],
    cards: []
  }))
  const joined = joinedReview(parts)
  assert.equal(joined?.lines.length, 10)
  assert.ok(joined?.lines.some(({ text }) => text.startsWith('Parte 2')))
  assert.equal(joined?.links.length, 1)
  assert.equal(joinedReview([{ lines: [], links: [], cards: [] }]), null)
})

test('the chapter of today is the first left, and one studied today stays until tomorrow', () => {
  const chapter = (from: number, review?: object): ReviewChapter =>
    ({ key: chapterKey({ from, title: 'x' }), title: 'x', from, ...(review && { review }) }) as ReviewChapter
  const book = [chapter(1, { done: '2026-12-22' }), chapter(2, { skipped: '2026-12-22' }), chapter(3), chapter(4)]
  assert.equal(chapterOfToday(book, '2026-12-23'), 2)
  const studied = [book[0], book[1], chapter(3, { done: '2026-12-23' }), book[3]]
  assert.equal(chapterOfToday(studied, '2026-12-23'), 2)
  assert.equal(chapterOfToday(studied, '2026-12-24'), 3)
  assert.equal(chapterOfToday(book.slice(0, 2), '2026-12-23'), -1)
})

test('the words of a book cannot write commands in the map', () => {
  const source = mapSource([
    ['Vienna"]; click n0 "x', 'Ordine <b>'],
    ['vienna"]; click n0 "x', 'Pace']
  ])
  assert.equal(
    source,
    'graph LR\n  n0["Vienna    click n0  x"]\n  n1["Ordine  b"]\n  n2["Pace"]\n  n0 --> n1\n  n0 --> n2'
  )
})

test('what was reviewed is read back from disk, and a broken review does not take the document with it', () => {
  const review = {
    chapter: '1·Uno',
    lines: [{ text: 'Una riga', quote: 'una riga', page: 3 }],
    links: [['A', 'B']],
    cards: [{ question: 'Q', answer: 'A' }],
    done: '2026-12-23'
  }
  assert.deepEqual(reviewsFrom([review, { chapter: '' }, 4]), [review])
  const [doc] = readProjectDocuments({
    documents: [{ id: 'a', name: 'a.pdf', text: 'x', addedAt: 1, outline: [{ title: 'Uno', page: 0 }], reviews: 'no' }]
  })
  assert.deepEqual(doc, { id: 'a', name: 'a.pdf', text: 'x', addedAt: 1 })
})

test('the key of a chapter is the same after it was saved, also with a title written with odd spaces', () => {
  const text = `[capitolo 1]\nIl  faro \n${long}\n\n[capitolo 2]\nDue\n${long}`
  const [chapter] = chaptersOf({ text })
  const key = chapterKey(chapter)
  assert.equal(reviewsFrom([{ chapter: key }])?.[0].chapter, key)
})
