// Checks the first-start setup: recommended model, download and trial answer, against a fake Ollama.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { after, before, test } from 'node:test'
import { SETUP } from '../src/main/setup'
import { createConversation, getState, loadStore, updateSettings } from '../src/main/store'
import { isInstalled, recommendedModel } from '../src/shared/recommendedModel'
import { completedTries } from '../src/shared/firstTries'
import { isVersionEnough } from '../src/shared/python'
import { readPullLine, sumLayers, type Layers } from '../src/shared/download'

// What the fake Ollama has downloaded and the `num_ctx` of its last chat request.
let downloaded: string[] = []
let usedNumCtx = 0
const fake = createServer((req, res) => {
  if (req.url === '/api/tags') return void res.end(JSON.stringify({ models: downloaded.map((name) => ({ name })) }))
  if (req.url === '/api/ps') return void res.end(JSON.stringify({ models: [] }))
  let body = ''
  req.on('data', (chunk) => (body += chunk))
  req.on('end', () => {
    const data = JSON.parse(body)
    if (req.url === '/api/pull') {
      if (data.model === 'manca:1b') return void res.end('{"error":"pull model manifest: file does not exist"}\n')
      downloaded = [data.model]
      res.write('{"status":"pulling manifest"}\n{"status":"pulling a","digest":"a","total":100,"completed":40}\n')
      return void res.end('{"status":"pulling a","digest":"a","total":100,"completed":100}\n{"status":"success"}\n')
    }
    usedNumCtx = data.options.num_ctx
    res.end(JSON.stringify({ message: { content: 'Sono pronto.' }, done: true }) + '\n')
  })
})

before(async () => {
  await new Promise<void>((ready) => fake.listen(0, '127.0.0.1', ready))
  loadStore()
  updateSettings({ ollamaUrl: `http://127.0.0.1:${(fake.address() as AddressInfo).port}`, numCtx: 12000 })
})
after(() => {
  fake.closeAllConnections()
  fake.close()
})

/** Waits up to 2 seconds for something to become true, and fails if it never does. */
async function waitFor(isTrue: () => Promise<boolean>) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (await isTrue()) return
    await new Promise((again) => setTimeout(again, 20))
  }
  assert.fail('non è successo in tempo')
}

test('every computer has its recommended model', () => {
  /** Recommended model for a computer with this memory, Mac or not, and this video memory (GB). */
  const modelFor = (memoryGb: number, mac: boolean, videoGb?: number) =>
    recommendedModel({ memoriaGb: memoryGb, mac, videoGb }).nome
  assert.equal(modelFor(8, true), 'gemma4:e2b-it-qat')
  assert.equal(modelFor(16, true), 'gemma4:12b-it-qat')
  assert.equal(modelFor(24, true), 'gemma4:26b-a4b-it-qat')
  assert.equal(modelFor(64, true), 'gemma4:31b-it-qat')
  // Windows declares a bit less than the size sold in shops.
  assert.equal(modelFor(15.7, false), 'gemma4:e2b-it-qat')
  assert.equal(modelFor(31.8, false), 'gemma4:12b-it-qat')
  assert.equal(modelFor(15.7, false, 7.99), 'gemma4:e2b-it-qat')
  assert.equal(modelFor(31.8, false, 11.99), 'gemma4:12b-it-qat')
  assert.equal(modelFor(63.8, false, 23.99), 'gemma4:26b-a4b-it-qat')
  assert.ok(isInstalled(['llama3:latest'], 'llama3'))
  assert.ok(!isInstalled(['gemma4:12b-it-qat'], 'gemma4'))
})

test('the download adds up piece by piece', () => {
  const layers: Layers = new Map()
  readPullLine(layers, '{"digest":"a","total":10,"completed":4}')
  readPullLine(layers, '{"digest":"b","total":30}')
  readPullLine(layers, '{"digest":"a","total":10,"completed":10}')
  assert.deepEqual(sumLayers(layers), { fatto: 10, totale: 40 })
  assert.deepEqual(readPullLine(layers, '{"status":"success"}'), { finito: true })
  assert.deepEqual(readPullLine(layers, '{"error":"no"}'), { errore: 'no' })
  assert.deepEqual(readPullLine(layers, 'non è json'), {})
  assert.ok(isVersionEnough('3.10\n') && isVersionEnough('3.14') && !isVersionEnough('3.9') && !isVersionEnough(''))
})

test('it downloads the model and makes it the default, in the empty chat too', async () => {
  const chat = createConversation()
  await SETUP.scarica('gemma4:12b-it-qat')
  await waitFor(async () => Boolean((await SETUP.stato()).scaricamento?.finito))
  const now = await SETUP.stato()
  assert.deepEqual([now.scaricamento?.fatto, now.scaricamento?.totale], [100, 100])
  assert.equal(now.modello, 'gemma4:12b-it-qat')
  assert.ok(now.status.models.includes(now.modello))
  assert.equal(getState().conversations.find((item) => item.id === chat.id)?.model, 'gemma4:12b-it-qat')
})

test('a download gone wrong says so, and a strange name does not start', async () => {
  await SETUP.scarica('manca:1b')
  await waitFor(async () => Boolean((await SETUP.stato()).scaricamento?.errore))
  assert.match((await SETUP.stato()).scaricamento!.errore!, /non riuscito/)
  await SETUP.ferma()
  await SETUP.scarica('due parole; rm')
  assert.equal((await SETUP.stato()).scaricamento, null)
})

test('the trial uses the same memory as the chats', async () => {
  const outcome = await SETUP.prova()
  assert.deepEqual([outcome.ok, outcome.testo], [true, 'Sono pronto.'])
  assert.equal(usedNumCtx, getState().settings.numCtx)
})

test('the first tries are marked only when there is the answer', () => {
  const chat = createConversation()
  chat.messages = [
    { id: '1', role: 'user', content: 'Cosa vedi?', image: 'data:image/png;base64,AA' },
    { id: '2', role: 'assistant', content: '' }
  ]
  assert.deepEqual(completedTries([chat], []), [])
  chat.messages[1] = {
    id: '2',
    role: 'assistant',
    content: 'Un gatto.',
    traces: [{ id: 't', name: 'web_search', label: '', detail: '' }]
  }
  chat.messages.push(
    { id: '3', role: 'user', content: 'Riassumi', documenti: [{ nome: 'a.pdf', testo: 'ciao' }] },
    { id: '4', role: 'assistant', content: 'Ciao.' }
  )
  assert.deepEqual(completedTries([chat], [{ id: 'q', nome: 'Casa', nota: 'Il gatto si chiama Tito.' }]).sort(), [
    'documento',
    'domanda',
    'foto',
    'quaderno',
    'web'
  ])
})
