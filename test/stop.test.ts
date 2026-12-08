// Checks Stop, errors halfway and deleting a chat that is answering: what stays in the context and
// that the pending searches do not start. Uses a fake model and a fake Python.
import assert from 'node:assert/strict'
import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { startChat, stopChat } from '../src/main/chat'
import { createService } from '../src/main/service'
import { createConversation, getConversation, loadStore, updateSettings } from '../src/main/store'
import type { ChatEvent, ChatStart } from '../src/shared/types'

/** A fake model that stops mid sentence, fails, or asks for three searches. */
let modo: 'testo' | 'meta' | 'errore' | 'ricerche' = 'testo'
let giri = 0
const finto = createServer((req, res) => {
  if (req.url === '/api/tags' || req.url === '/api/ps') return void res.end(JSON.stringify({ models: [] }))
  let corpo = ''
  req.on('data', (pezzo) => (corpo += pezzo))
  req.on('end', () => {
    if (JSON.parse(corpo).stream === false) return void res.end(JSON.stringify({ message: { content: '{}' } }))
    if (modo === 'meta') return void res.write(JSON.stringify({ message: { content: 'Il primo punto è questo' } }) + '\n')
    if (modo === 'errore') {
      res.write(JSON.stringify({ message: { content: 'Quasi' } }) + '\n')
      return void res.end(JSON.stringify({ error: 'out of memory' }) + '\n')
    }
    if (modo === 'ricerche' && giri++ === 0) {
      const tool_calls = [0, 1, 2].map((index) => ({ index, function: { name: 'web_search', arguments: { query: `q${index}` } } }))
      return void res.end(JSON.stringify({ message: { content: 'Cerco.', tool_calls }, done: true }) + '\n')
    }
    res.end(JSON.stringify({ message: { content: 'ok' }, done: true }) + '\n')
  })
})

// Folder of the fake Python and the file where it notes each start.
const cartella = mkdtempSync(join(tmpdir(), 'lume-python-'))
const avviate = join(cartella, 'avviate')

before(async () => {
  await new Promise<void>((pronto) => finto.listen(0, '127.0.0.1', pronto))
  loadStore()
  updateSettings({ ollamaUrl: `http://127.0.0.1:${(finto.address() as AddressInfo).port}` })
  // A fake, slow Python that notes every time it starts. On Windows a script is not executable.
  if (process.platform === 'win32') return
  const python = join(cartella, 'python3')
  writeFileSync(python, `#!/bin/sh\necho x >> '${avviate}'\nexec sleep 30\n`)
  chmodSync(python, 0o755)
  updateSettings({ pythonPath: python })
})
after(() => {
  finto.closeAllConnections()
  finto.close()
})

/** Waits for `ms` milliseconds. */
const attesa = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
/** Waits up to 3 seconds for a condition, and fails if it never comes true. */
async function finche(condizione: () => boolean) {
  for (let giro = 0; giro < 300 && !condizione(); giro += 1) await attesa(10)
  assert.ok(condizione())
}

let n = 0
/** A question with new message ids each time. */
function richiesta(conversationId: string, text: string, webSearch = false): ChatStart {
  n += 1
  return { conversationId, userId: `u${n}`, assistantId: `a${n}`, text, mode: 'chat', model: 'm', webSearch }
}

/** The roles of the context of a chat, in order. */
const ruoli = (id: string) => getConversation(id)!.transcript.map((turno) => turno.role)

test('dopo Stop il modello ricorda la risposta a metà', async () => {
  modo = 'meta'
  const chat = createConversation()
  const eventi: ChatEvent[] = []
  const lavoro = startChat((event) => eventi.push(event), richiesta(chat.id, 'Elenca tre punti'))
  await finche(() => eventi.some((e) => e.type === 'token'))
  stopChat()
  await lavoro
  modo = 'testo'
  assert.deepEqual(ruoli(chat.id), ['user', 'assistant'])
  assert.equal(getConversation(chat.id)!.transcript[1].content, 'Il primo punto è questo')
  assert.equal(eventi.filter((e) => e.type === 'aborted').length, 1)
})

test('eliminare la chat che sta rispondendo la ferma, e «Annulla» la riporta', async () => {
  modo = 'meta'
  const servizio = createService(() => {})
  const chat = createConversation()
  const eventi: ChatEvent[] = []
  const lavoro = startChat((event) => eventi.push(event), richiesta(chat.id, 'Elenca tre punti'))
  await finche(() => eventi.some((e) => e.type === 'token'))
  servizio.deleteConversation({ id: chat.id }, { remoto: true })
  await lavoro
  modo = 'testo'
  assert.equal(getConversation(chat.id), null)
  servizio.ripristinaConversazione({ id: chat.id }, { remoto: true })
  assert.equal(getConversation(chat.id)?.messages.at(-1)?.content, 'Il primo punto è questo')
})

test('anche dopo un errore a metà resta quello che si legge', async () => {
  modo = 'errore'
  const chat = createConversation()
  await startChat(() => {}, richiesta(chat.id, 'Racconta'))
  modo = 'testo'
  assert.equal(getConversation(chat.id)!.messages.at(-1)?.content, 'Quasi')
  assert.equal(getConversation(chat.id)!.transcript.at(-1)?.content, 'Quasi')
})

test('Stop durante la ricerca chiude subito e non fa partire le altre', { skip: process.platform === 'win32' }, async () => {
  modo = 'ricerche'
  giri = 0
  const chat = createConversation()
  const eventi: ChatEvent[] = []
  const lavoro = startChat((event) => eventi.push(event), richiesta(chat.id, 'prima domanda', true))
  await finche(() => existsSync(avviate))
  const da = Date.now()
  stopChat()
  // It closes in the same instant: the next message finds the context in order.
  assert.ok(eventi.some((e) => e.type === 'aborted'))
  await startChat(() => {}, richiesta(chat.id, 'seconda domanda'))
  await lavoro
  assert.ok(Date.now() - da < 5000)
  assert.equal(readFileSync(avviate, 'utf8').trim().split('\n').length, 1)
  assert.deepEqual(ruoli(chat.id), ['user', 'assistant', 'user', 'assistant'])
  assert.equal(getConversation(chat.id)!.transcript[1].content, 'Cerco.')
})
