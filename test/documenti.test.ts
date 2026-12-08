// Checks reading long documents in parts (`shared/documenti.ts`) and what reaches the model.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { after, before, test } from 'node:test'
import { startChat } from '../src/main/chat'
import { createConversation, getConversation, loadStore, updateSettings } from '../src/main/store'
import { caratteriPagina, dividi, spazioDocumenti, troppoLunghi } from '../src/shared/documenti'
import type { ChatEvent } from '../src/shared/types'

/** A fake model that takes one note per part, then answers. */
const richieste: { stream: boolean; messages: { content: string }[] }[] = []
const finto = createServer((req, res) => {
  if (req.url === '/api/tags') return void res.end(JSON.stringify({ models: [] }))
  if (req.url === '/api/ps') return void res.end(JSON.stringify({ models: [] }))
  let corpo = ''
  req.on('data', (pezzo) => (corpo += pezzo))
  req.on('end', () => {
    const chiesto = JSON.parse(corpo)
    richieste.push(chiesto)
    if (chiesto.stream) return void res.end(JSON.stringify({ message: { content: 'Ecco.' }, done: true }) + '\n')
    const parte = /Parte (\d+) di/.exec(chiesto.messages[1].content)?.[1]
    res.end(JSON.stringify({ message: { content: parte ? `appunto ${parte}` : '{}' } }))
  })
})

before(async () => {
  await new Promise<void>((pronto) => finto.listen(0, '127.0.0.1', pronto))
  loadStore()
  updateSettings({ ollamaUrl: `http://127.0.0.1:${(finto.address() as AddressInfo).port}`, numCtx: 16384 })
})
after(() => {
  finto.closeAllConnections()
  finto.close()
})

const paragrafo = 'Il contratto prevede una consegna entro il mese e una penale per ogni giorno di ritardo.\n\n'

test('le parti stanno nella misura e non perdono testo', () => {
  const testo = paragrafo.repeat(500)
  const parti = dividi(testo, 10_000)
  assert.ok(parti.length > 1 && parti.every((parte) => parte.length <= 10_000))
  assert.equal(parti.join(' ').replace(/\s+/g, ''), testo.replace(/\s+/g, ''))
})

test('lo spazio segue il contesto impostato', () => {
  assert.ok(spazioDocumenti(16384) > 30_000)
  assert.ok(spazioDocumenti(8192) < spazioDocumenti(16384))
  assert.equal(troppoLunghi([{ nome: 'a', testo: 'x'.repeat(20_000) }], spazioDocumenti(16384)), false)
})

test('un documento lungo si legge a parti e al modello arrivano gli appunti', async () => {
  const chat = createConversation()
  const eventi: ChatEvent[] = []
  const testo = paragrafo.repeat(800)
  await startChat((event) => eventi.push(event), {
    conversationId: chat.id,
    userId: 'u',
    assistantId: 'a',
    text: 'Quali penali ci sono?',
    documenti: [{ nome: 'contratto.pdf', testo }],
    mode: 'chat',
    model: 'm',
    webSearch: false
  })
  const attese = dividi(testo.trim(), 24_000).length
  const letture = eventi.filter((e) => e.type === 'activity' && e.text.startsWith('Leggo il documento'))
  assert.equal(letture.length, attese)
  const alModello = richieste.find((r) => r.stream)!.messages.at(-1)!.content
  assert.match(alModello, new RegExp(`letto in ${attese} parti`))
  assert.match(alModello, new RegExp(`appunto ${attese}`))
  assert.ok(alModello.length < 10_000)
  // In the chat the document stays whole, to read it again or redo the answer.
  assert.equal(getConversation(chat.id)?.messages[0].documento?.testo.length, testo.trim().length)
  assert.equal(getConversation(chat.id)?.messages.at(-1)?.content, 'Ecco.')
})

test('le pagine web si accorciano quando il contesto è piccolo', () => {
  assert.equal(caratteriPagina(16384), 8000)
  assert.ok(caratteriPagina(8192) * 4 <= spazioDocumenti(8192))
  assert.equal(caratteriPagina(4096), 2000)
  assert.equal(caratteriPagina(4096, true), 8000)
})
