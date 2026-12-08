// Checks the disk space and the errors of a model download, against a fake Ollama.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { after, before, test } from 'node:test'
import { SETUP } from '../src/main/setup'
import { loadStore, updateSettings } from '../src/main/store'
import { missingSpace, isLocalOllama } from '../src/shared/download'

/** A fake Ollama: it downloads nothing, it only sends the lines. */
let requestClosed = false
const fake = createServer((req, res) => {
  if (req.url !== '/api/pull') return void res.end(JSON.stringify({ models: [] }))
  let body = ''
  req.on('data', (chunk) => (body += chunk))
  req.on('end', () => {
    if (JSON.parse(body).model === 'enorme:1b') {
      res.on('close', () => (requestClosed = true))
      // A model that fits on no disk; the request stays open, as a real download would.
      return void res.write('{"status":"pulling a","digest":"a","total":1000000000000000000}\n')
    }
    res.write('{"status":"pulling a","digest":"a","total":100,"completed":40}\n')
    setTimeout(() => res.destroy(), 30)
  })
})

before(async () => {
  await new Promise<void>((ready) => fake.listen(0, '127.0.0.1', ready))
  loadStore()
  updateSettings({ ollamaUrl: `http://127.0.0.1:${(fake.address() as AddressInfo).port}` })
})
after(() => {
  fake.closeAllConnections()
  fake.close()
})

/** Starts a download and waits for the error it ends with. */
async function downloadError(name: string): Promise<string> {
  await SETUP.scarica(name)
  for (let attempt = 0; attempt < 150; attempt += 1) {
    const written = (await SETUP.stato()).scaricamento?.errore
    if (written) return written
    await new Promise((again) => setTimeout(again, 20))
  }
  return assert.fail('non è arrivato nessun errore')
}

test('the room on the disk counts what is left to download, plus a margin', () => {
  assert.equal(missingSpace(20e9, 16e9), '')
  assert.match(missingSpace(10e9, 16e9), /almeno 7 GB/)
  assert.match(missingSpace(10.25e9, 16e9), /almeno 6,8 GB/)
  // Resumed at 14 GB out of 16: what is missing is enough.
  assert.equal(missingSpace(5e9, 16e9 - 14e9), '')
  // The small pieces at the end stop nothing, and if the disk cannot be read it goes on.
  assert.equal(missingSpace(1e9, 12_000), '')
  assert.equal(missingSpace(null, 16e9), '')
})

test('the disk is looked at only if Ollama is on this computer', () => {
  for (const url of ['http://127.0.0.1:11434', 'http://localhost:11434', 'http://[::1]:11434'])
    assert.ok(isLocalOllama(url), url)
  for (const url of ['http://192.168.1.5:11434', 'https://127.esempio.it', 'boh']) assert.ok(!isLocalOllama(url), url)
})

test('without space the download does not start, and Ollama is stopped', async () => {
  assert.match(
    await downloadError('enorme:1b'),
    /^Sul disco non c’è abbastanza spazio\. Libera almeno .+ GB e riprova\.$/
  )
  for (let attempt = 0; attempt < 50 && !requestClosed; attempt += 1)
    await new Promise((again) => setTimeout(again, 20))
  assert.ok(requestClosed)
})

test('a connection dropped halfway says it can be resumed', async () => {
  assert.equal(await downloadError('caduto:1b'), 'Lo scaricamento si è interrotto. Riprova: riparte da dove era.')
})
