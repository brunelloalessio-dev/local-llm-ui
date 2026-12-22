// Books as publishers really make them: many chapters in a file, parts and lists of printed pages, titles as pictures.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { textPages } from '../src/shared/documentCitations'
import { PROJECT_DOCUMENT_CHARS } from '../src/shared/limits'
import { officeText } from '../src/shared/office/officeText'
import { zipOf } from '../src/shared/office/zipWrite'

/**
 * A book from its pages and its contents.
 *
 * @param pages name and body of each page, in order
 * @param nav the body of the ePub 3 contents
 * @param order the names in the order of reading, when it is not that of the pages
 */
function book(pages: Record<string, string>, nav: string, order = Object.keys(pages)): Uint8Array {
  const item = (id: string, more = '') =>
    `<item id="${id}" href="${id}.xhtml" media-type="application/xhtml+xml"${more}/>`
  return zipOf([
    ['META-INF/container.xml', '<container><rootfiles><rootfile full-path="b.opf"/></rootfiles></container>'],
    [
      'b.opf',
      `<package><metadata><dc:title>Prova</dc:title></metadata><manifest>${Object.keys(pages)
        .map((id) => item(id))
        .join('')}${item('nav', ' properties="nav"')}</manifest>` +
        `<spine>${['nav', ...order].map((id) => `<itemref idref="${id}"/>`).join('')}</spine></package>`
    ],
    ['nav.xhtml', `<html><body>${nav}</body></html>`],
    ...Object.entries(pages).map(([id, body]): [string, string] => [`${id}.xhtml`, `<html><body>${body}</body></html>`])
  ])
}
const toc = (...lines: string[]) => `<nav epub:type="toc"><ol>${lines.join('')}</ol></nav>`
const line = (href: string, title: string, inside = '') =>
  `<li><a href="${href}">${title}</a>${inside && `<ol>${inside}</ol>`}</li>`
/** The first words of each part with its number. */
const parts = async (bytes: Uint8Array) =>
  textPages(await officeText(bytes, 'epub'))
    .filter(({ page }) => page !== null)
    .map(({ page, text }) => [page, text.split('\n')[0]])

test('more chapters in one file are cut at their places', async () => {
  const one =
    '<h2 id="a">Capitolo primo</h2><p>Uno.</p><h2 id="b">Capitolo secondo</h2><p>Due.</p><p id="z">Ancora.</p><h2 id="c">Capitolo terzo</h2><p>Tre.</p>'
  const nav = toc(
    line('t.xhtml#a', 'Capitolo primo'),
    line('t.xhtml#b', 'Capitolo secondo'),
    line('t.xhtml#c', 'Capitolo terzo')
  )
  assert.deepEqual(await parts(book({ t: one }, nav)), [
    [1, 'Capitolo primo'],
    [2, 'Capitolo secondo'],
    [3, 'Capitolo terzo']
  ])
})

test('«Il faro» and «I delfini» are titles, not Roman numbers', async () => {
  const titles = ['La partenza', 'I delfini', 'Il faro', 'La riva']
  const pages = Object.fromEntries(titles.map((title, at) => [`p${at}`, `<h1>${title}</h1>`]))
  const nav = toc(...titles.map((title, at) => line(`p${at}.xhtml`, title)))
  assert.deepEqual(
    await parts(book(pages, nav)),
    titles.map((title, at) => [at + 1, title])
  )
})

test('a title page out of the contents does not take the number of the first chapter', async () => {
  const nav = toc(line('a.xhtml', 'La casa'), line('b.xhtml', 'Il mare'), line('c.xhtml', 'La sera'))
  const pages = { copy: '<p>Copyright 2020</p>', a: '<p>La casa.</p>', b: '<p>Il mare.</p>', c: '<p>La sera.</p>' }
  assert.deepEqual(await parts(book(pages, nav)), [
    [1, 'La casa.'],
    [2, 'Il mare.'],
    [3, 'La sera.']
  ])
})

test('printed pages and landmarks are not chapters, nor are the sections inside one', async () => {
  const nav =
    toc(
      line(
        'a.xhtml',
        'Parte prima',
        line('a.xhtml#c1', '1. Il porto', line('s.xhtml', 'Una sezione')) + line('b.xhtml', '2. La nave')
      )
    ) +
    '<nav epub:type="page-list"><ol><li><a href="s.xhtml">12</a></li></ol></nav><nav epub:type="landmarks"><ol><li><a href="b.xhtml">Inizio</a></li></ol></nav>'
  const pages = { a: '<h1>Parte prima</h1><h2 id="c1">Il porto</h2>', s: '<p>Sezione.</p>', b: '<h2>La nave</h2>' }
  const found = await officeText(book(pages, nav), 'epub')
  assert.deepEqual(
    textPages(found)
      .slice(1)
      .map(({ page, text }) => [page, text]),
    [
      [1, 'Il porto\n\nSezione.'],
      [2, 'La nave']
    ]
  )
})

test('a title drawn as a picture goes to the words after it', async () => {
  const nav = toc(line('a.xhtml', 'Capitolo 1'), line('i.xhtml', 'Capitolo 2'), line('c.xhtml', 'Capitolo 3'))
  const pages = { a: '<p>Uno.</p>', i: '<img src="x.jpg"/>', b: '<p>Due.</p>', c: '<p>Tre.</p>' }
  assert.deepEqual(await parts(book(pages, nav)), [
    [1, 'Uno.'],
    [2, 'Due.'],
    [3, 'Tre.']
  ])
})

test('a few numbered chapters keep their numbers among many other pages', async () => {
  const rows = ['Copertina', 'Dedica', 'Nota', 'Capitolo 1', 'Capitolo 2', 'Capitolo 3', 'Ringraziamenti', 'Indice']
  const pages = Object.fromEntries(rows.map((title, at) => [`p${at}`, `<p>${title}</p>`]))
  const found = await parts(book(pages, toc(...rows.map((title, at) => line(`p${at}.xhtml`, title)))))
  assert.deepEqual(
    found.map(([page]) => page),
    [1, 2, 3, 4, 5]
  )
  assert.equal(found[0][1], 'Capitolo 1')
})

test('a book made to fill the memory or to freeze the page does neither', async () => {
  const big = `<p>${'parola '.repeat(60_000)}</p>`
  const again = await officeText(book({ a: big }, toc(line('a.xhtml', 'A')), Array(5000).fill('a')), 'epub')
  assert.ok(again.length < 600_000)
  const many = Object.fromEntries(Array.from({ length: 12 }, (_, at) => [`p${at}`, big]))
  assert.ok((await officeText(book(many, ''), 'epub')).length < PROJECT_DOCUMENT_CHARS * 2)
  const start = Date.now()
  await officeText(book({ a: `<!DOCTYPE ${'<!DOCTYPE '.repeat(200_000)}`, b: '<p>x</p>' }, ''), 'epub')
  assert.ok(Date.now() - start < 3000)
})
