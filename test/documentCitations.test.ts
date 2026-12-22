import { test } from 'node:test'
import assert from 'node:assert/strict'
import { citedPages, documentAtPage, pdfAtPage, readCitedPages, textPages } from '../src/shared/documentCitations'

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

test('with more PDFs the one whose page says what the answer says is opened', () => {
  const lighthouse = { name: 'faro.pdf', text: '[pagina 1]\nIl faro\n\n[pagina 2]\nLa lente arriva a 24 miglia.' }
  const policy = { name: 'polizza.pdf', text: '[pagina 1]\nPolizza\n\n[pagina 2]\nFranchigia per il furto: 250 euro.' }
  const answer = 'Il faro si vede da lontano.\nLa franchigia per il furto è di 250 euro [pagina 2].'
  assert.equal(pdfAtPage([lighthouse, policy], 2, answer), 1)
  assert.equal(pdfAtPage([policy, lighthouse], 2, answer), 0)
  // Two pages that say the same: the name written beside the citation decides, then the order.
  const copy = { name: 'vecchia.pdf', text: policy.text }
  assert.equal(pdfAtPage([policy, copy], 2, 'In vecchia.pdf la franchigia è di 250 euro [pagina 2].'), 1)
  assert.equal(pdfAtPage([policy, copy], 2, answer), 0)
  // One that does not have the page never wins over one that has it.
  assert.equal(pdfAtPage([{ name: 'a.pdf', text: '[pagina 1]\nfranchigia furto 250' }, lighthouse], 2, answer), 1)
  assert.equal(pdfAtPage([lighthouse], 9, answer), 0)
})

test('the name of a PDF counts only as a whole word', () => {
  const text = '[pagina 2]\nFranchigia 250 euro'
  const other = '[pagina 2]\nNiente di simile'
  assert.equal(
    pdfAtPage(
      [
        { name: '1.pdf', text: other },
        { name: 'polizza.pdf', text }
      ],
      2,
      'Sono 210 euro di franchigia [pagina 2]'
    ),
    1
  )
  assert.equal(
    pdfAtPage(
      [
        { name: 'fran.pdf', text: other },
        { name: 'b.pdf', text }
      ],
      2,
      'La franchigia è 250 [pagina 2]'
    ),
    1
  )
  assert.equal(
    pdfAtPage(
      [
        { name: 'altro.pdf', text },
        { name: 'casa.pdf', text }
      ],
      2,
      'Franchigia 250, in casa.pdf [pagina 2]'
    ),
    1
  )
})

test('a chapter is looked for in a book, and a page in a PDF', () => {
  const steps = [
    {
      pages: [
        { document: 'Polizza.pdf', page: 3 },
        { document: 'Faro.epub', page: 3 }
      ]
    }
  ]
  assert.equal(documentAtPage(steps, 3, true), 'Faro.epub')
  assert.equal(documentAtPage(steps, 3), 'Polizza.pdf')
  assert.equal(documentAtPage([{ pages: [{ document: 'Polizza.pdf', page: 3 }] }], 3, true), null)
})
