// Measures how many times App and the context consumers render while a long reply arrives.
// Outside the app: it seeds 200 made-up chats in a temporary folder, builds the interface with
// react-dom/profiling (out/profile/, see electron.vite.config.ts) and drives one answer.
// Run: node scripts/profileRenders.mjs [--gia-costruita]
// --gia-costruita skips the build when out/profile is already the profiling build of this source.
import { execFileSync } from 'node:child_process'
import { createServer } from 'node:http'
import { mkdtempSync, readFileSync, writeFileSync, cpSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { _electron as electron } from 'playwright'

const require = createRequire(import.meta.url)
const root = fileURLToPath(new URL('..', import.meta.url))
const MODEL = 'finto:1b'
const CHATS = 200
/** Pieces of the answer. Each one is sent on its own, slower than a frame, so they do not collapse into one. */
const CHUNKS = 48
const CHUNK_GAP_MS = 40
const MARKER = 'misura-profilo-fine'
const HOOK = 'profile-hook.js'

const { values } = parseArgs({ options: { 'gia-costruita': { type: 'boolean' } } })

/**
 * One made-up chat, in the shape saved on disk.
 *
 * @param {number} index from 1
 * @param {number} now timestamp the newest chat uses
 * @returns {object} the chat
 */
function conversation(index, now) {
  const id = `c${String(index).padStart(3, '0')}`
  const time = now - index * 60_000
  const question = `Domanda ${index}`
  const answer = `Risposta ${index}`
  return {
    id,
    title: `Chat ${id}`,
    mode: 'chat',
    model: MODEL,
    webSearch: false,
    createdAt: time,
    updatedAt: time,
    quadernoId: 'personale',
    messages: [
      { id: `${id}-u`, role: 'user', content: question },
      { id: `${id}-a`, role: 'assistant', content: answer }
    ],
    transcript: [
      { role: 'user', content: question },
      { role: 'assistant', content: answer }
    ]
  }
}

/**
 * Writes 200 chats and points the model at the fake server.
 *
 * @param {string} folder temporary data folder
 * @param {string} ollamaUrl address of the fake
 * @returns {void}
 */
function seed(folder, ollamaUrl) {
  const now = Date.now()
  const conversations = []
  for (let index = 1; index <= CHATS; index += 1) conversations.push(conversation(index, now))
  const data = {
    settings: {
      ollamaUrl,
      defaultModel: MODEL,
      soloMac: true,
      lingua: 'it',
      provider: 'ollama',
      retentionDays: 0,
      think: false
    },
    conversations,
    activeId: 'c001'
  }
  writeFileSync(join(folder, 'dati.json'), JSON.stringify(data))
}

/**
 * A stand-in for Ollama that drips one long answer. Nothing is loaded.
 *
 * @returns {Promise<{ url: string, close: () => void }>}
 */
function startFake() {
  const model = { name: MODEL, model: MODEL, size: 1_000_000 }
  /** @type {import('node:http').Server} */
  const server = createServer((req, res) => {
    if (req.url === '/api/tags' || req.url === '/api/ps') {
      res.end(JSON.stringify({ models: [model] }))
      return
    }
    let body = ''
    req.on('data', (chunk) => (body += chunk))
    req.on('end', () => {
      void answer(req.url || '', body, res)
    })
  })
  return new Promise((ready) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      ready({
        url: `http://127.0.0.1:${port}`,
        close: () => {
          server.closeAllConnections()
          server.close()
        }
      })
    })
  })
}

/**
 * Answers one request: a whole JSON object for titles, a slow stream for the chat.
 *
 * @param {string} url request path
 * @param {string} body raw body
 * @param {import('node:http').ServerResponse} res response
 * @returns {Promise<void>}
 */
async function answer(url, body, res) {
  const request = body ? JSON.parse(body) : {}
  if (url !== '/api/chat' || request.stream === false) {
    res.end(JSON.stringify({ message: { content: '{}' } }))
    return
  }
  for (let index = 1; index <= CHUNKS; index += 1) {
    const word = index === CHUNKS ? ` ${MARKER}` : ` pezzo${index}`
    res.write(`${JSON.stringify({ message: { content: word }, done: false })}\n`)
    await new Promise((done) => setTimeout(done, CHUNK_GAP_MS))
  }
  res.end(`${JSON.stringify({ message: { content: '' }, done: true, prompt_eval_count: 12, eval_count: CHUNKS })}\n`)
}

/**
 * Builds main, preload and the interface with react-dom/profiling.
 *
 * @returns {void}
 */
function buildProfiling() {
  execFileSync('npm', ['run', 'build'], {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, FIOCA_PROFILE: '1' }
  })
}

/**
 * Puts the counter in front of the bundle. The page only runs files of its own, so the hook is a file.
 *
 * @param {string} rendererDir the profiling renderer output
 * @returns {void}
 */
function installHook(rendererDir) {
  cpSync(join(root, 'scripts', 'profileHook.js'), join(rendererDir, HOOK))
  const htmlPath = join(rendererDir, 'index.html')
  const html = readFileSync(htmlPath, 'utf8')
  if (html.includes(HOOK)) return
  writeFileSync(htmlPath, html.replace('<head>', `<head>\n    <script src="./${HOOK}"></script>`))
}

/**
 * Opens the profiling build on the seeded folder and sends one message.
 *
 * @param {string} dataDir data folder
 * @returns {Promise<object>} boot and stream counts
 */
async function measure(dataDir) {
  const executablePath = require('electron')
  const mainFile = join(root, 'out', 'profile', 'main', 'index.js')
  const env = { ...process.env, LUME_DATI: dataDir, LUME_PORTA: '8791' }
  delete env.ELECTRON_RUN_AS_NODE
  delete env.FIOCA_PROFILE
  const app = await electron.launch({ executablePath, args: [mainFile], cwd: root, env, timeout: 60_000 })
  try {
    const page = await app.firstWindow()
    await page.locator('#messaggio').waitFor({ timeout: 30_000 })
    const news = page.getByRole('button', { name: 'Va bene' })
    if (await news.isVisible().catch(() => false)) await news.click()
    await page.locator('#messaggio').fill('Scrivi una frase lunga.')
    // Let the draft's own render land before the reply is counted.
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
    await page.evaluate(() => window.__fiocaProfile.setPhase('stream'))
    await page.getByRole('button', { name: 'Invia' }).click()
    await page.getByText(MARKER).waitFor({ timeout: 30_000 })
    await page.getByRole('button', { name: 'Invia' }).waitFor({ timeout: 15_000 })
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
    return page.evaluate(() => window.__fiocaProfile.take())
  } finally {
    await app.close()
  }
}

/**
 * The components the slices feed, with how often they rendered during the reply.
 *
 * @param {Record<string, number>} byName counts from the page
 * @returns {Record<string, number>} the ones worth reading, largest first
 */
function watched(byName) {
  const names = [
    'App',
    'Sidebar',
    'ChatRow',
    'DateBlock',
    'ChatPane',
    'Message',
    'Composer',
    'MessageInput',
    'CommandPalette',
    'AppSheets',
    'PageUpdater',
    'MenuDrawer',
    'ContextStack'
  ]
  /** @type {Record<string, number>} */
  const picked = {}
  for (const name of names) picked[name] = byName[name] || 0
  return picked
}

/**
 * Seeds, builds, measures and prints the counts.
 *
 * @returns {Promise<void>}
 */
async function main() {
  const rendererDir = join(root, 'out', 'profile', 'renderer')
  if (!values['gia-costruita'] || !existsSync(join(rendererDir, 'index.html'))) buildProfiling()
  installHook(rendererDir)
  const dataDir = mkdtempSync(join(tmpdir(), 'lume-profilo-'))
  const fake = await startFake()
  seed(dataDir, fake.url)
  try {
    const counts = await measure(dataDir)
    const report = {
      chats: CHATS,
      chunks: CHUNKS,
      chunkGapMs: CHUNK_GAP_MS,
      dataDir,
      bootCommits: counts.boot.commits,
      streamCommits: counts.stream.commits,
      watched: watched(counts.stream.byName),
      streamTop: Object.entries(counts.stream.byName)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 20)
    }
    console.log('PROFILE_JSON_START')
    console.log(JSON.stringify(report, null, 2))
    console.log('PROFILE_JSON_END')
  } finally {
    fake.close()
  }
}

await main()
