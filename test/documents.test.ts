// Checks reading long documents in parts (`shared/documentParts.ts`) and what reaches the model.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { after, before, test } from 'node:test'
import { startChat } from '../src/main/chat'
import { requestDocuments } from '../src/main/reply/request'
import { createConversation, getConversation, loadStore, updateSettings } from '../src/main/store'
import { pageChars, splitIntoParts, documentBudget, tooLong } from '../src/shared/documentParts'
import type { ChatEvent } from '../src/shared/types'

/** A fake model that takes one note per part, then answers. */
const requests: { stream: boolean; messages: { content: string }[] }[] = []
const fake = createServer((req, res) => {
  if (req.url === '/api/tags') return void res.end(JSON.stringify({ models: [] }))
  if (req.url === '/api/ps') return void res.end(JSON.stringify({ models: [] }))
  let body = ''
  req.on('data', (chunk) => (body += chunk))
  req.on('end', () => {
    const asked = JSON.parse(body)
    requests.push(asked)
    if (asked.stream) return void res.end(JSON.stringify({ message: { content: 'Ecco.' }, done: true }) + '\n')
    const part = /Parte (\d+) di/.exec(asked.messages[1].content)?.[1]
    res.end(JSON.stringify({ message: { content: part ? `appunto ${part}` : '{}' } }))
  })
})

before(async () => {
  await new Promise<void>((ready) => fake.listen(0, '127.0.0.1', ready))
  loadStore()
  updateSettings({ ollamaUrl: `http://127.0.0.1:${(fake.address() as AddressInfo).port}`, numCtx: 16384 })
})
after(() => {
  fake.closeAllConnections()
  fake.close()
})

const paragraph = 'Il contratto prevede una consegna entro il mese e una penale per ogni giorno di ritardo.\n\n'

test('the parts fit the size and lose no text', () => {
  const text = paragraph.repeat(500)
  const parts = splitIntoParts(text, 10_000)
  assert.ok(parts.length > 1 && parts.every((part) => part.length <= 10_000))
  assert.equal(parts.join(' ').replace(/\s+/g, ''), text.replace(/\s+/g, ''))
})

test('the room follows the context that was set', () => {
  assert.ok(documentBudget(16384) > 30_000)
  assert.ok(documentBudget(8192) < documentBudget(16384))
  assert.equal(tooLong([{ nome: 'a', testo: 'x'.repeat(20_000) }], documentBudget(16384)), false)
})

test('a long document is read in parts and the model gets the notes', async () => {
  const chat = createConversation()
  const events: ChatEvent[] = []
  const text = paragraph.repeat(800)
  await startChat((event) => events.push(event), {
    conversationId: chat.id,
    userId: 'u',
    assistantId: 'a',
    text: 'Quali penali ci sono?',
    documenti: [{ nome: 'contratto.pdf', testo: text }],
    mode: 'chat',
    model: 'm',
    webSearch: false
  })
  const expected = splitIntoParts(text.trim(), 24_000).length
  const reads = events.filter((e) => e.type === 'activity' && e.text.startsWith('Leggo il documento'))
  assert.equal(reads.length, expected)
  const toModel = requests.find((r) => r.stream)!.messages.at(-1)!.content
  assert.match(toModel, new RegExp(`letto in ${expected} parti`))
  assert.match(toModel, new RegExp(`appunto ${expected}`))
  assert.ok(toModel.length < 10_000)
  // In the chat the document stays whole, to read it again or redo the answer.
  assert.equal(getConversation(chat.id)?.messages[0].documento?.testo.length, text.trim().length)
  assert.equal(getConversation(chat.id)?.messages.at(-1)?.content, 'Ecco.')
})

test('four documents reach the model, and a fifth does not', () => {
  const kept = requestDocuments({
    conversationId: 'c',
    userId: 'u',
    assistantId: 'a',
    text: '',
    mode: 'chat',
    model: 'm',
    webSearch: false,
    documenti: [1, 2, 3, 4, 5].map((n) => ({ nome: `n${n}.txt`, testo: `testo ${n}` }))
  })
  assert.deepEqual(
    kept.map((doc) => doc.nome),
    ['n1.txt', 'n2.txt', 'n3.txt', 'n4.txt']
  )
})

test('web pages get shorter when the context is small', () => {
  assert.equal(pageChars(16384), 8000)
  assert.ok(pageChars(8192) * 4 <= documentBudget(8192))
  assert.equal(pageChars(4096), 2000)
  assert.equal(pageChars(4096, true), 8000)
})
