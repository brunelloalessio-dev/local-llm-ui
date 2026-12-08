// Checks the disk space and the errors of a model download, against a fake Ollama.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { after, before, test } from 'node:test'
import { PREPARAZIONE } from '../src/main/preparazione'
import { loadStore, updateSettings } from '../src/main/store'
import { missingSpace, isLocalOllama } from '../src/shared/download'

/** A fake Ollama: it downloads nothing, it only sends the lines. */
let richiestaChiusa = false
const finto = createServer((req, res) => {
  if (req.url !== '/api/pull') return void res.end(JSON.stringify({ models: [] }))
  let corpo = ''
  req.on('data', (pezzo) => (corpo += pezzo))
  req.on('end', () => {
    if (JSON.parse(corpo).model === 'enorme:1b') {
      res.on('close', () => (richiestaChiusa = true))
      // A model that fits on no disk; the request stays open, as a real download would.
      return void res.write('{"status":"pulling a","digest":"a","total":1000000000000000000}\n')
    }
    res.write('{"status":"pulling a","digest":"a","total":100,"completed":40}\n')
    setTimeout(() => res.destroy(), 30)
  })
})

before(async () => {
  await new Promise<void>((pronto) => finto.listen(0, '127.0.0.1', pronto))
  loadStore()
  updateSettings({ ollamaUrl: `http://127.0.0.1:${(finto.address() as AddressInfo).port}` })
})
after(() => {
  finto.closeAllConnections()
  finto.close()
})

/** Starts a download and waits for the error it ends with. */
async function errore(nome: string): Promise<string> {
  await PREPARAZIONE.scarica(nome)
  for (let giro = 0; giro < 150; giro += 1) {
    const scritto = (await PREPARAZIONE.stato()).scaricamento?.errore
    if (scritto) return scritto
    await new Promise((ancora) => setTimeout(ancora, 20))
  }
  return assert.fail('non è arrivato nessun errore')
}

test('il posto sul disco conta quello che resta da scaricare, più un margine', () => {
  assert.equal(missingSpace(20e9, 16e9), '')
  assert.match(missingSpace(10e9, 16e9), /almeno 7 GB/)
  assert.match(missingSpace(10.25e9, 16e9), /almeno 6,8 GB/)
  // Resumed at 14 GB out of 16: what is missing is enough.
  assert.equal(missingSpace(5e9, 16e9 - 14e9), '')
  // The small pieces at the end stop nothing, and if the disk cannot be read it goes on.
  assert.equal(missingSpace(1e9, 12_000), '')
  assert.equal(missingSpace(null, 16e9), '')
})

test('il disco si guarda solo se Ollama è su questo computer', () => {
  for (const url of ['http://127.0.0.1:11434', 'http://localhost:11434', 'http://[::1]:11434']) assert.ok(isLocalOllama(url), url)
  for (const url of ['http://192.168.1.5:11434', 'https://127.esempio.it', 'boh']) assert.ok(!isLocalOllama(url), url)
})

test('senza spazio lo scaricamento non parte, e Ollama viene fermato', async () => {
  assert.match(await errore('enorme:1b'), /^Sul disco non c’è abbastanza spazio\. Libera almeno .+ GB e riprova\.$/)
  for (let giro = 0; giro < 50 && !richiestaChiusa; giro += 1) await new Promise((ancora) => setTimeout(ancora, 20))
  assert.ok(richiestaChiusa)
})

test('una connessione caduta a metà dice che si può riprendere', async () => {
  assert.equal(await errore('caduto:1b'), 'Lo scaricamento si è interrotto. Riprova: riparte da dove era.')
})
