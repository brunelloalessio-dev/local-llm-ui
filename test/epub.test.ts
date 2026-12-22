// A book without protection is read by chapters, and an answer cites the chapter.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { textPages } from '../src/shared/documentCitations'
import { ProtectedBookError } from '../src/shared/office/epub'
import { officeText } from '../src/shared/office/officeText'
import { linkPageCitations, pageOfHref } from '../src/shared/pageCitations'
import { buildDocumentIndex, documentSearchAnswer, searchDocuments } from '../src/shared/projectDocuments'
import { makeEpub } from './epubFile'

test('the chapters have the numbers of the book, not those of its files', async () => {
  const text = await officeText(makeEpub(), 'epub')
  assert.match(text, /^Libro: «Il guardiano del faro», di Livia Marini\. /)
  const pages = textPages(text)
  assert.deepEqual(
    pages.map(({ page }) => page),
    [null, 1, 2, 3, 4]
  )
  assert.match(pages[0].text, /Questo libro parla di un faro/)
  assert.match(pages[1].text, /^Capitolo I\n\nPietro arrivò all’isola nel 1874\.\n\nPioveva\.$/)
  // A chapter in two files is one, and what is not text never gets in.
  assert.match(pages[2].text, /La lanterna si ruppe\.\n\nLa riparò con lo spago\.$/)
  assert.doesNotMatch(text, /alert|color:red/)
  assert.match(pages[4].text, /^Ringraziamenti/)
})

test('without a table of contents each file with a title is a chapter', async () => {
  const pages = textPages(await officeText(makeEpub({ untitled: true }), 'epub'))
  assert.equal(pages.filter(({ page }) => page !== null).length, 4)
  assert.match(pages.find(({ page }) => page === 3)?.text ?? '', /Nostromo/)
})

test('a protected book says so; fonts alone that are locked do not matter', async () => {
  await assert.rejects(
    officeText(makeEpub({ protectedBy: 'http://www.w3.org/2001/04/xmlenc#aes128-cbc' }), 'epub'),
    ProtectedBookError
  )
  assert.match(await officeText(makeEpub({ protectedBy: 'http://www.idpf.org/2008/embedding' }), 'epub'), /Nostromo/)
})

test('a search finds the chapter, and its citation becomes a link', async () => {
  const text = await officeText(makeEpub(), 'epub')
  const index = buildDocumentIndex([{ id: 'a', name: 'faro.epub', text, addedAt: 1 }])
  const hits = searchDocuments(index, 'come si chiama il gatto')
  assert.equal(hits[0].page, 3)
  assert.match(documentSearchAnswer(hits), /«faro\.epub», capitolo 3:/)
  assert.match(documentSearchAnswer(hits), /«\[capitolo N\]»/)
  assert.doesNotMatch(documentSearchAnswer([{ name: 'a.pdf', page: 2, text: 'x' }]), /capitolo/)
  const linked = linkPageCitations('Nostromo [capitolo 3], e [pagina 2].')
  assert.equal(linked, 'Nostromo [capitolo 3](#capitolo-3), e [pagina 2](#pagina-2).')
  assert.equal(pageOfHref('#capitolo-3'), 3)
})
