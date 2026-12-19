import { test } from 'node:test'
import assert from 'node:assert/strict'
import { citedPages, documentAtPage, readCitedPages, textPages } from '../src/shared/documentCitations'

test('the pages found are kept once each, best first, and pieces without a page give none', () => {
  const hits = [
    { name: 'Polizza.pdf', page: 4, text: 'a' },
    { name: 'Contratto.docx', page: null, text: 'b' },
    { name: 'Polizza.pdf', page: 4, text: 'c' },
    { name: 'Listino.pdf', page: 1, text: 'd' }
  ]
  assert.deepEqual(citedPages(hits), [
    { document: 'Polizza.pdf', page: 4 },
    { document: 'Listino.pdf', page: 1 }
  ])
})

test('a saved step keeps only the well-formed pages', () => {
  const value = [
    { document: 'A.pdf', page: 2 },
    { document: 'B.pdf', page: 0 },
    { page: 3 },
    'x',
    { document: 'C.pdf', page: 1.5 }
  ]
  assert.deepEqual(readCitedPages(value), [{ document: 'A.pdf', page: 2 }])
  assert.deepEqual(readCitedPages('nothing'), [])
})

test('a cited page opens the document that has it, else the first one found, else nothing', () => {
  const steps = [
    {},
    {
      pages: [
        { document: 'Polizza.pdf', page: 4 },
        { document: 'Listino.pdf', page: 1 }
      ]
    }
  ]
  assert.equal(documentAtPage(steps, 1), 'Listino.pdf')
  assert.equal(documentAtPage(steps, 4), 'Polizza.pdf')
  assert.equal(documentAtPage(steps, 9), 'Polizza.pdf')
  assert.equal(documentAtPage([{ pages: 'broken' }], 1), null)
  assert.equal(documentAtPage(undefined, 1), null)
})

test('the text of a document is cut at its page marks for the viewer', () => {
  assert.deepEqual(textPages('Intro\n\n[pagina 1]\nCiao\n\n[pagina 2]\nMondo'), [
    { page: null, text: 'Intro' },
    { page: 1, text: 'Ciao' },
    { page: 2, text: 'Mondo' }
  ])
  assert.deepEqual(textPages('Solo testo'), [{ page: null, text: 'Solo testo' }])
  assert.deepEqual(textPages(''), [])
})
