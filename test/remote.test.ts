import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { request } from 'node:http'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { PAGINA_WEB, startRemote, stopRemote } from '../src/main/remote'
import { getState, loadStore, updateSettings } from '../src/main/store'

const PORTA = 18000 + (process.pid % 2000)
process.env.LUME_PORTA = String(PORTA)

function chiedi(percorso: string, opzioni: { method?: string; headers?: Record<string, string> } = {}) {
  return new Promise<{ status: number; tipo: string; corpo: string }>((resolve, reject) => {
    const req = request(
      { host: '127.0.0.1', port: PORTA, path: percorso, method: opzioni.method || 'GET', headers: opzioni.headers },
      (res) => {
        let corpo = ''
        res.on('data', (pezzo) => (corpo += pezzo))
        res.on('end', () => resolve({ status: res.statusCode || 0, tipo: String(res.headers['content-type']), corpo }))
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

test('il lettore dei PDF esce come JavaScript', async () => {
  assert.match((await chiedi('/assets/lettore.mjs')).tipo, /^text\/javascript/)
})
