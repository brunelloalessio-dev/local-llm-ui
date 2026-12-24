// The news of the morning sheet, read from made-up newspapers on this computer: one that fails, one too big, one written
// in the old letters. Nothing goes out: the weather is off and the addresses are all 127.0.0.1.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { after, before, beforeEach, test } from 'node:test'
import { readMorningOnline } from '../src/main/morning'
import { loadStore, updateSettings } from '../src/main/store'
import { NEWS_FEED_BYTES_MAX } from '../src/shared/limits'
import type { MorningNews } from '../src/shared/morning'

/** How many times each path was asked. */
const asked = new Map<string, number>()
/** One piece of news of a file. */
const item = (title: string, n: number): string =>
  `<item><title>${title}</title><link>https://giornale.example/${n}</link></item>`
/** A whole file. `letters` is the encoding it says it is written in. */
const feed = (titles: string[], letters = 'UTF-8'): string =>
  `<?xml version="1.0" encoding="${letters}"?><rss><channel>${titles.map(item).join('')}</channel></rss>`

/** What each path answers. */
const PAGES: Record<string, { status?: number; type?: string; body: Buffer | string }> = {
  '/good': { body: feed(['La neve in città', 'Il treno nuovo', 'La mostra', 'La quarta']) },
  '/broken': { status: 500, body: feed(['Non si deve vedere']) },
  '/page': { type: 'text/html', body: '<!doctype html><title>Un sito</title><p>Nessuna notizia' },
  // Its news come first: only the size can stop it.
  '/huge': { body: feed(['Troppo grande']) + ' '.repeat(NEWS_FEED_BYTES_MAX) },
  '/old-declared': { body: Buffer.from(feed(['La città è più calda'], 'ISO-8859-1'), 'latin1') },
  '/old-header': {
    type: 'text/xml; charset=ISO-8859-1',
    body: Buffer.from(feed(['Perché no']).replace(' encoding="UTF-8"', ''), 'latin1')
  }
}
const server = createServer((request, response) => {
  const path = request.url ?? ''
  asked.set(path, (asked.get(path) ?? 0) + 1)
  const { status = 200, type = 'application/rss+xml', body } = PAGES[path] ?? { status: 404, body: '' }
  // ! `write` leaves out `content-length`: the size of the huge one is found out only while reading.
  response.writeHead(status, { 'Content-Type': type })
  response.write(body)
  response.end()
})
let address = ''

before(async () => {
  loadStore()
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  address = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})
after(() => {
  server.close()
  server.closeAllConnections()
})
beforeEach(() => asked.clear())

/** Reads the sheet with some of those newspapers. ! What came is kept for the day: each test has days of its own. */
async function newsOf(day: number, ...paths: string[]): Promise<MorningNews> {
  updateSettings({ morningNews: true, morningPlace: '', morningFeeds: paths.map((path) => address + path) })
  return (await readMorningOnline(new Date(2026, 10, day, 7))).news
}

test('the first titles come with their page and the newspaper, and are read once a day', async () => {
  const news = await newsOf(1, '/good')
  assert.deepEqual(news, {
    state: 'ok',
    items: ['La neve in città', 'Il treno nuovo', 'La mostra'].map((title, n) => ({
      title,
      url: `https://giornale.example/${n}`,
      source: '127.0.0.1'
    }))
  })
  assert.deepEqual(await newsOf(1, '/good'), news)
  assert.equal(asked.get('/good'), 1)
})

test('a newspaper that fails is named and the others stay', async () => {
  for (const [place, path] of ['/broken', '/page', '/huge', '/missing'].entries()) {
    const news = await newsOf(2 + place, path, '/good')
    assert.ok(news.state === 'ok', path)
    assert.deepEqual(news.failed, ['127.0.0.1'], path)
    assert.deepEqual(
      news.items.map(({ title }) => title),
      ['La neve in città', 'Il treno nuovo', 'La mostra'],
      path
    )
  }
})

test('when none answers it says so, and asks again the next time', async () => {
  assert.deepEqual(await newsOf(10, '/broken', '/huge'), { state: 'failed' })
  await newsOf(10, '/broken', '/huge')
  assert.equal(asked.get('/broken'), 2)
})

test('other newspapers are read again on the same day, and with the news off nobody is asked', async () => {
  await newsOf(11, '/good')
  assert.deepEqual(await newsOf(11, '/broken'), { state: 'failed' })
  asked.clear()
  updateSettings({ morningNews: false })
  assert.deepEqual((await readMorningOnline(new Date(2026, 10, 11, 8))).news, { state: 'off' })
  assert.equal(asked.size, 0)
})

// TODO: `limitedText` reads everything as UTF-8. Once it follows the encoding the newspaper declares, `todo` goes away.
test('a newspaper written in the old letters keeps its accents', { todo: true }, async () => {
  for (const [place, [path, title]] of [
    ['/old-declared', 'La città è più calda'],
    ['/old-header', 'Perché no']
  ].entries()) {
    const news = await newsOf(12 + place, path)
    assert.equal(news.state === 'ok' && news.items[0].title, title, path)
  }
})
