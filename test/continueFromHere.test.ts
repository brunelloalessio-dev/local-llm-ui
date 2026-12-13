// Checks «Continue from here»: a new chat that starts from the summary of an older one, against a fake model.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { after, before, test } from 'node:test'
import { continueFromHere, startChat } from '../src/main/chat'
import { createConversation, getConversation, getState, loadStore, updateSettings } from '../src/main/store'
import { savedContinuation } from '../src/shared/continuation'

const fake = createServer((req, res) => {
  if (req.url === '/api/tags' || req.url === '/api/ps') return void res.end(JSON.stringify({ models: [] }))
  let body = ''
  req.on('data', (chunk) => (body += chunk))
  req.on('end', () => {
    const asked = JSON.parse(body)
    if (asked.stream) return void res.end(JSON.stringify({ message: { content: 'Va bene.' }, done: true }) + '\n')
    const isSummary = asked.messages[0].content.startsWith('Riassumi')
    res.end(JSON.stringify({ message: { content: isSummary ? 'Ada abita a Parma.' : '{}' } }))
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

let n = 0
/** Sends a message in the chat `id` and waits for the reply. */
async function write(id: string, text: string) {
  n += 1
  await startChat(() => {}, {
    conversationId: id,
    userId: `u${n}`,
    assistantId: `a${n}`,
    text,
    mode: 'chat',
    model: 'm',
    webSearch: false
  })
}

test('the new chat starts from the summary and the original stays as it was', async () => {
  const chat = createConversation()
  await write(chat.id, 'Mi chiamo Ada e abito a Parma, e vorrei organizzare un viaggio')
  await write(chat.id, 'Che tempo fa di solito a maggio?')
  const original = structuredClone(getConversation(chat.id)!)
  const firstAnswer = original.messages[1].id

  assert.deepEqual(await continueFromHere(chat.id, firstAnswer), { ok: true })

  const next = getConversation(getState().activeId!)!
  assert.notEqual(next.id, chat.id)
  assert.equal(next.messages.length, 0)
  assert.match(next.title, /continua/)
  assert.equal(next.contestoCompatto, true)
  assert.match(next.transcript[0].content, /Ada abita a Parma/)
  assert.deepEqual(next.continuedFrom, { id: chat.id, title: original.title, summary: 'Ada abita a Parma.' })
  // What came after the chosen message stays only in the original.
  assert.deepEqual(getConversation(chat.id)!.messages, original.messages)
})

test('a missing message is refused, and nothing is created', async () => {
  const chat = createConversation()
  const before = getState().conversations.length
  const result = await continueFromHere(chat.id, 'nope')
  assert.equal(result.ok, false)
  assert.equal(getState().conversations.length, before)
})

test('the origin read from outside is checked', () => {
  assert.equal(savedContinuation(null), undefined)
  assert.equal(savedContinuation({ id: 'a', title: 'T' }), undefined)
  assert.deepEqual(savedContinuation({ id: 'a', summary: 'S' }), { id: 'a', title: 'Chat', summary: 'S' })
})
