import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { request, type IncomingHttpHeaders } from 'node:http'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { gunzipSync } from 'node:zlib'
import { PAGINA_WEB, startRemote, stopRemote } from '../src/main/remote'
import { getState, loadStore, updateSettings } from '../src/main/store'

const PORTA = 18000 + (process.pid % 2000)
process.env.LUME_PORTA = String(PORTA)

function chiedi(percorso: string, opzioni: { method?: string; headers?: Record<string, string> } = {}) {
  type Esito = { status: number; tipo: string; corpo: string; grezzo: Buffer; intestazioni: IncomingHttpHeaders }
  return new Promise<Esito>((resolve, reject) => {
    const req = request(
      { host: '127.0.0.1', port: PORTA, path: percorso, method: opzioni.method || 'GET', headers: opzioni.headers },
      (res) => {
        const pezzi: Buffer[] = []
        res.on('data', (pezzo: Buffer) => pezzi.push(pezzo))
        res.on('end', () => {
          const grezzo = Buffer.concat(pezzi)
          resolve({
            status: res.statusCode || 0,
            tipo: String(res.headers['content-type']),
            corpo: grezzo.toString(),
            grezzo,
            intestazioni: res.headers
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

test('risponde con il suo indirizzo e con lume.local, non con il nome di un altro sito', async () => {
  assert.equal((await chiedi('/api/health')).status, 200)
  assert.equal((await chiedi('/api/health', { headers: { host: `lume.local:${PORTA}` } })).status, 200)
  assert.equal((await chiedi('/api/state', { headers: { host: `sito.example:${PORTA}` } })).status, 403)
})

test('un altro sito non può mandare comandi', async () => {
  const prima = getState().conversations.length
  for (const origin of ['https://sito.example', 'null']) {
    const esito = await chiedi('/api/conversations', { method: 'POST', headers: { origin } })
    assert.equal(esito.status, 403)
  }
  assert.equal(getState().conversations.length, prima)
})

test('la pagina pubblica, la stessa origine e i programmi senza origine passano', async () => {
  for (const headers of [{ origin: PAGINA_WEB }, { origin: `http://127.0.0.1:${PORTA}` }, {}] as Record<string, string>[]) {
    assert.equal((await chiedi('/api/conversations', { method: 'POST', headers })).status, 200)
  }
})

test('una cartella o un indirizzo scritto male non fanno cadere il server', async () => {
  assert.equal((await chiedi('/assets')).status, 200)
  assert.equal((await chiedi('/%E0%A4%A')).status, 400)
  assert.ok([200, 400].includes((await chiedi('//')).status))
  assert.equal((await chiedi('/api/health')).status, 200)
})

test('un altro sito non può mettere la pagina in un riquadro', async () => {
  assert.equal((await chiedi('/')).intestazioni['content-security-policy'], "frame-ancestors 'self'")
})

const compresso = { 'accept-encoding': 'gzip, deflate' }

test('al telefono la pagina e le chat arrivano compresse', async () => {
  const file = await chiedi('/assets/lettore.mjs', { headers: compresso })
  assert.equal(file.intestazioni['content-encoding'], 'gzip')
  assert.equal(gunzipSync(file.grezzo).toString(), 'export {}')
  const stato = await chiedi('/api/state', { headers: compresso })
  assert.equal(stato.intestazioni['content-encoding'], 'gzip')
  assert.ok(JSON.parse(gunzipSync(stato.grezzo).toString()).settings)
  // Le risposte piccole e chi non chiede la compressione restano come prima.
  assert.equal((await chiedi('/api/health', { headers: compresso })).intestazioni['content-encoding'], undefined)
  assert.equal((await chiedi('/api/state')).intestazioni['content-encoding'], undefined)
})

test('il telefono tiene la pagina e i file, e li usa senza richiederli', async () => {
  assert.match(String((await chiedi('/assets/lettore.mjs')).intestazioni['cache-control']), /immutable/)
  for (const percorso of ['/', '/index.html', '/?v=1']) {
    // no-cache o no-store obbligherebbero a chiedere al computer, che può essere spento.
    assert.equal((await chiedi(percorso)).intestazioni['cache-control'], 'max-age=2592000')
  }
  // La pagina data al posto di un indirizzo sconosciuto non va tenuta sotto quel nome.
  assert.equal((await chiedi('/qualcosa.png')).intestazioni['cache-control'], 'no-store')
})

test('un file di assets/ che non c’è più non riceve la pagina', async () => {
  const sparito = await chiedi('/assets/vecchio.js')
  assert.equal(sparito.status, 404)
  assert.equal(sparito.intestazioni['cache-control'], 'no-store')
  assert.doesNotMatch(sparito.tipo, /text\/html/)
})

test('il lettore dei PDF esce come JavaScript', async () => {
  assert.match((await chiedi('/assets/lettore.mjs')).tipo, /^text\/javascript/)
})
