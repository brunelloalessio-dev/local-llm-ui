// Checks the server for the other devices (`main/remote.ts`): which hosts and origins are let in,
// compression, caching and bad addresses.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { request, type IncomingHttpHeaders } from 'node:http'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { gunzipSync } from 'node:zlib'
import { WEB_PAGE } from '../src/main/httpAnswer'
import { startRemote, stopRemote } from '../src/main/remote'
import { getState, loadStore, updateSettings } from '../src/main/store'

// A port of its own, so that two runs at once do not collide.
const PORT = 18000 + (process.pid % 2000)
process.env.LUME_PORTA = String(PORT)

/**
 * A raw HTTP request to the server, so that `host` and `origin` can be faked.
 *
 * @param path Path, such as `/api/state`.
 * @param options Method and headers.
 * @returns Status, content type, body as text and as bytes, and headers.
 */
function ask(path: string, options: { method?: string; headers?: Record<string, string> } = {}) {
  type Answer = { status: number; type: string; body: string; raw: Buffer; headers: IncomingHttpHeaders }
  return new Promise<Answer>((resolve, reject) => {
    const req = request(
      { host: '127.0.0.1', port: PORT, path: path, method: options.method || 'GET', headers: options.headers },
      (res) => {
        const chunks: Buffer[] = []
        res.on('data', (chunk: Buffer) => chunks.push(chunk))
        res.on('end', () => {
          const raw = Buffer.concat(chunks)
          resolve({
            status: res.statusCode || 0,
            type: String(res.headers['content-type']),
            body: raw.toString(),
            raw,
            headers: res.headers
          })
        })
      }
    )
    req.on('error', reject)
    req.end()
  })
}

before(async () => {
  const web = join(process.resourcesPath, 'web')
  mkdirSync(join(web, 'assets'), { recursive: true })
  writeFileSync(join(web, 'index.html'), '<!doctype html>')
  writeFileSync(join(web, 'assets', 'lettore.mjs'), 'export {}')
  loadStore()
  updateSettings({ soloMac: true })
  startRemote()
  await new Promise((resolve) => setTimeout(resolve, 150))
})
after(() => stopRemote())

test('answers with its own address and with lume.local, not with the name of another site', async () => {
  assert.equal((await ask('/api/health')).status, 200)
  assert.equal((await ask('/api/health', { headers: { host: `lume.local:${PORT}` } })).status, 200)
  assert.equal((await ask('/api/state', { headers: { host: `sito.example:${PORT}` } })).status, 403)
})

test('another site cannot send commands', async () => {
  const earlier = getState().conversations.length
  for (const origin of ['https://sito.example', 'null']) {
    const answer = await ask('/api/conversations', { method: 'POST', headers: { origin } })
    assert.equal(answer.status, 403)
  }
  assert.equal(getState().conversations.length, earlier)
})

test('the public page, the same origin and programs without origin get through', async () => {
  for (const headers of [{ origin: WEB_PAGE }, { origin: `http://127.0.0.1:${PORT}` }, {}] as Record<
    string,
    string
  >[]) {
    assert.equal((await ask('/api/conversations', { method: 'POST', headers })).status, 200)
  }
})

test('a folder or a badly written address do not bring the server down', async () => {
  assert.equal((await ask('/assets')).status, 200)
  assert.equal((await ask('/%E0%A4%A')).status, 400)
  assert.ok([200, 400].includes((await ask('//')).status))
  assert.equal((await ask('/api/health')).status, 200)
})

test('another site cannot put the page in a frame', async () => {
  assert.equal((await ask('/')).headers['content-security-policy'], "frame-ancestors 'self'")
})

// What a browser that accepts compression sends.
const compressed = { 'accept-encoding': 'gzip, deflate' }

test('the page and the chats reach the phone compressed', async () => {
  const file = await ask('/assets/lettore.mjs', { headers: compressed })
  assert.equal(file.headers['content-encoding'], 'gzip')
  assert.equal(gunzipSync(file.raw).toString(), 'export {}')
  const state = await ask('/api/state', { headers: compressed })
  assert.equal(state.headers['content-encoding'], 'gzip')
  assert.ok(JSON.parse(gunzipSync(state.raw).toString()).settings)
  // Small answers and whoever does not ask for compression stay as before.
  assert.equal((await ask('/api/health', { headers: compressed })).headers['content-encoding'], undefined)
  assert.equal((await ask('/api/state')).headers['content-encoding'], undefined)
})

test('the phone keeps the page and the files, and uses them without asking again', async () => {
  assert.match(String((await ask('/assets/lettore.mjs')).headers['cache-control']), /immutable/)
  for (const path of ['/', '/index.html', '/?v=1']) {
    // no-cache or no-store would force asking the computer, which may be off.
    assert.equal((await ask(path)).headers['cache-control'], 'max-age=2592000')
  }
  // The page given for an unknown address must not be kept under that name.
  assert.equal((await ask('/qualcosa.png')).headers['cache-control'], 'no-store')
})

test('a file of assets/ that is no longer there does not get the page', async () => {
  const gone = await ask('/assets/vecchio.js')
  assert.equal(gone.status, 404)
  assert.equal(gone.headers['cache-control'], 'no-store')
  assert.doesNotMatch(gone.type, /text\/html/)
})

test('the PDF reader goes out as JavaScript', async () => {
  assert.match((await ask('/assets/lettore.mjs')).type, /^text\/javascript/)
})
