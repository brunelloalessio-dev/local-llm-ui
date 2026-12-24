// The newspapers of the morning sheet: reading their files, and which ones are chosen.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { decodeXml } from '../src/shared/office/xml'
import { feedAddress, feedItems, feedsToRead, newsFeedsFrom, NEWSPAPERS } from '../src/shared/newsFeeds'

const rss = (items: string) =>
  `<?xml version="1.0"?><rss version="2.0"><channel><title>Il giornale</title><link>https://g.it</link>${items}</channel></rss>`

test('titles and addresses are read from RSS, and what is not a page is left out', () => {
  const file = rss(
    '<item><title><![CDATA[Tregua di <b>Natale</b>]]></title><link>https://g.it/1?a=1&amp;b=2</link><description>x</description></item>' +
      '<item><title>C&#x27;è neve</title><link>\nhttps://g.it/2\n</link></item>' +
      '<item><title>Trappola</title><link>javascript:alert(1)</link></item>' +
      '<item><title></title><link>https://g.it/3</link></item>' +
      '<item><title>La stessa</title><link>https://g.it/2</link></item>'
  )
  assert.deepEqual(feedItems(file, 5), [
    { title: 'Tregua di Natale', url: 'https://g.it/1?a=1&b=2' },
    { title: "C'è neve", url: 'https://g.it/2' }
  ])
  assert.equal(feedItems(file, 1).length, 1)
})

test('Atom has the address in an attribute, and a page that is no feed gives nothing', () => {
  const file =
    '<feed xmlns="http://www.w3.org/2005/Atom"><title>Blog</title><entry><title type="html">Una prova</title>' +
    '<link rel="self" href="https://b.org/x.atom"/><link rel="alternate" href="https://b.org/prova"/></entry></feed>'
  assert.deepEqual(feedItems(file, 3), [{ title: 'Una prova', url: 'https://b.org/prova' }])
  assert.deepEqual(feedItems('<!doctype html><html><title>Errore 403</title></html>', 3), [])
  assert.deepEqual(feedItems('', 3), [])
})

test('a picture, a podcast or a source inside the news does not lend it its title or its link', () => {
  const file = rss(
    '<item><title>Notizia</title><itunes:title>Doppia</itunes:title><link>https://g.it/1</link>' +
      '<media:content url="x"><media:title>Foto</media:title></media:content><image><link>https://g.it/foto</link></image></item>' +
      '<item><title><![CDATA[L&#8217;Italia e il Q&amp;A]]></title><link>https://g.it/2</link></item>'
  )
  assert.deepEqual(feedItems(file, 5), [
    { title: 'Notizia', url: 'https://g.it/1' },
    { title: 'L’Italia e il Q&A', url: 'https://g.it/2' }
  ])
})

test('an address may be typed without https, and only that of a page is taken', () => {
  assert.equal(feedAddress(' ilsito.it/rss '), 'https://ilsito.it/rss')
  assert.equal(feedAddress('http://ilsito.it/rss'), 'http://ilsito.it/rss')
  for (const wrong of ['', 'ciao', 'file:///etc/passwd', 'due parole.it', 'https://a:b@sito.it', 7])
    assert.equal(feedAddress(wrong), '', String(wrong))
})

test('the usual newspapers are read until someone chooses, each once', () => {
  assert.deepEqual(
    feedsToRead([], 'it').map(({ name }) => name),
    ['ANSA', 'Rai News']
  )
  assert.deepEqual(
    feedsToRead([], 'en').map(({ name }) => name),
    ['BBC News']
  )
  assert.deepEqual(newsFeedsFrom(['agi', 'agi', 'ilsito.it/rss', 'nessuno', 3]), ['agi', 'https://ilsito.it/rss'])
  assert.deepEqual(feedsToRead(['https://www.ilsito.it/rss'], 'it'), [
    { name: 'ilsito.it', url: 'https://www.ilsito.it/rss' }
  ])
  assert.ok(NEWSPAPERS.every(({ url }) => feedAddress(url) === url))
})

test('a link without its site is that of the newspaper, and an old encoding keeps its accents', () => {
  const file = rss('<item><title>Uno</title><link>/notizie/1</link></item>')
  assert.deepEqual(feedItems(file, 5, 'https://g.it/rss'), [{ title: 'Uno', url: 'https://g.it/notizie/1' }])
  assert.deepEqual(feedItems(file, 5), [])
  const old = Buffer.from('<?xml version="1.0" encoding="ISO-8859-1"?><t>città</t>', 'latin1')
  assert.match(decodeXml(old), /città/)
  assert.match(decodeXml(Buffer.from('<t>città</t>', 'latin1'), 'iso-8859-1'), /città/)
  assert.match(decodeXml(Buffer.from('<t>città</t>'), 'boh'), /città/)
})

test('a title made to hang the computer is read at once', () => {
  const started = performance.now()
  feedItems(rss(`<item><title><![CDATA[${'<'.repeat(1_000_000)}]]></title><link>https://g.it/1</link></item>`), 5)
  assert.ok(performance.now() - started < 1500)
})
