// Checks the first-start setup: recommended model, download and trial answer, against a fake Ollama.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { after, before, test } from 'node:test'
import { PREPARAZIONE } from '../src/main/preparazione'
import { createConversation, getState, loadStore, updateSettings } from '../src/main/store'
import { isInstalled, recommendedModel } from '../src/shared/recommendedModel'
import { completedTries } from '../src/shared/firstTries'
import { isVersionEnough } from '../src/shared/python'
import { readPullLine, sumLayers, type Layers } from '../src/shared/download'

// What the fake Ollama has downloaded and the `num_ctx` of its last chat request.
let scaricati: string[] = []
let numCtxUsato = 0
const finto = createServer((req, res) => {
  if (req.url === '/api/tags') return void res.end(JSON.stringify({ models: scaricati.map((name) => ({ name })) }))
  if (req.url === '/api/ps') return void res.end(JSON.stringify({ models: [] }))
  let corpo = ''
  req.on('data', (pezzo) => (corpo += pezzo))
  req.on('end', () => {
    const dati = JSON.parse(corpo)
    if (req.url === '/api/pull') {
      if (dati.model === 'manca:1b') return void res.end('{"error":"pull model manifest: file does not exist"}\n')
      scaricati = [dati.model]
      res.write('{"status":"pulling manifest"}\n{"status":"pulling a","digest":"a","total":100,"completed":40}\n')
      return void res.end('{"status":"pulling a","digest":"a","total":100,"completed":100}\n{"status":"success"}\n')
    }
    numCtxUsato = dati.options.num_ctx
    res.end(JSON.stringify({ message: { content: 'Sono pronto.' }, done: true }) + '\n')
  })
})

before(async () => {
  await new Promise<void>((pronto) => finto.listen(0, '127.0.0.1', pronto))
  loadStore()
  updateSettings({ ollamaUrl: `http://127.0.0.1:${(finto.address() as AddressInfo).port}`, numCtx: 12000 })
})
after(() => {
  finto.closeAllConnections()
  finto.close()
})

/** Waits up to 2 seconds for something to become true, and fails if it never does. */
async function finoA(vero: () => Promise<boolean>) {
  for (let giro = 0; giro < 100; giro += 1) {
    if (await vero()) return
    await new Promise((ancora) => setTimeout(ancora, 20))
  }
  assert.fail('non è successo in tempo')
}

test('ogni computer ha il suo modello consigliato', () => {
  /** Recommended model for a computer with this memory, Mac or not, and this video memory (GB). */
  const nome = (memoriaGb: number, mac: boolean, videoGb?: number) => recommendedModel({ memoriaGb, mac, videoGb }).nome
  assert.equal(nome(8, true), 'gemma4:e2b-it-qat')
  assert.equal(nome(16, true), 'gemma4:12b-it-qat')
  assert.equal(nome(24, true), 'gemma4:26b-a4b-it-qat')
  assert.equal(nome(64, true), 'gemma4:31b-it-qat')
  // Windows declares a bit less than the size sold in shops.
  assert.equal(nome(15.7, false), 'gemma4:e2b-it-qat')
  assert.equal(nome(31.8, false), 'gemma4:12b-it-qat')
  assert.equal(nome(15.7, false, 7.99), 'gemma4:e2b-it-qat')
  assert.equal(nome(31.8, false, 11.99), 'gemma4:12b-it-qat')
  assert.equal(nome(63.8, false, 23.99), 'gemma4:26b-a4b-it-qat')
  assert.ok(isInstalled(['llama3:latest'], 'llama3'))
  assert.ok(!isInstalled(['gemma4:12b-it-qat'], 'gemma4'))
})

test('lo scaricamento si somma pezzo per pezzo', () => {
  const strati: Layers = new Map()
  readPullLine(strati, '{"digest":"a","total":10,"completed":4}')
  readPullLine(strati, '{"digest":"b","total":30}')
  readPullLine(strati, '{"digest":"a","total":10,"completed":10}')
  assert.deepEqual(sumLayers(strati), { fatto: 10, totale: 40 })
  assert.deepEqual(readPullLine(strati, '{"status":"success"}'), { finito: true })
  assert.deepEqual(readPullLine(strati, '{"error":"no"}'), { errore: 'no' })
  assert.deepEqual(readPullLine(strati, 'non è json'), {})
  assert.ok(isVersionEnough('3.10\n') && isVersionEnough('3.14') && !isVersionEnough('3.9') && !isVersionEnough(''))
})

test('scarica il modello e lo mette di partenza, anche nella chat vuota', async () => {
  const chat = createConversation()
  await PREPARAZIONE.scarica('gemma4:12b-it-qat')
  await finoA(async () => Boolean((await PREPARAZIONE.stato()).scaricamento?.finito))
  const ora = await PREPARAZIONE.stato()
  assert.deepEqual([ora.scaricamento?.fatto, ora.scaricamento?.totale], [100, 100])
  assert.equal(ora.modello, 'gemma4:12b-it-qat')
  assert.ok(ora.status.models.includes(ora.modello))
  assert.equal(getState().conversations.find((item) => item.id === chat.id)?.model, 'gemma4:12b-it-qat')
})

test('uno scaricamento andato male lo dice, e un nome strano non parte', async () => {
  await PREPARAZIONE.scarica('manca:1b')
  await finoA(async () => Boolean((await PREPARAZIONE.stato()).scaricamento?.errore))
  assert.match((await PREPARAZIONE.stato()).scaricamento!.errore!, /non riuscito/)
  await PREPARAZIONE.ferma()
  await PREPARAZIONE.scarica('due parole; rm')
  assert.equal((await PREPARAZIONE.stato()).scaricamento, null)
})

test('la prova usa la stessa memoria delle chat', async () => {
  const esito = await PREPARAZIONE.prova()
  assert.deepEqual([esito.ok, esito.testo], [true, 'Sono pronto.'])
  assert.equal(numCtxUsato, getState().settings.numCtx)
})

test('le prime prove si segnano solo quando c’è la risposta', () => {
  const chat = createConversation()
  chat.messages = [
    { id: '1', role: 'user', content: 'Cosa vedi?', image: 'data:image/png;base64,AA' },
    { id: '2', role: 'assistant', content: '' }
  ]
  assert.deepEqual(completedTries([chat], []), [])
  chat.messages[1] = { id: '2', role: 'assistant', content: 'Un gatto.', traces: [{ id: 't', name: 'web_search', label: '', detail: '' }] }
  chat.messages.push(
    { id: '3', role: 'user', content: 'Riassumi', documenti: [{ nome: 'a.pdf', testo: 'ciao' }] },
    { id: '4', role: 'assistant', content: 'Ciao.' }
  )
  assert.deepEqual(completedTries([chat], [{ id: 'q', nome: 'Casa', nota: 'Il gatto si chiama Tito.' }]).sort(), ['documento', 'domanda', 'foto', 'quaderno', 'web'])
})
