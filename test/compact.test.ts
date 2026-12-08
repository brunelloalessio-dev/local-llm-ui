// Checks «Compatta», the summary that replaces the context of a long chat, against a fake model.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { after, before, test } from 'node:test'
import { compactConversation, startChat, stopChat } from '../src/main/chat'
import {
  createConversation,
  getConversation,
  loadStore,
  rewindLastTurn,
  saveConversation,
  updateSettings
} from '../src/main/store'
import { textToSummarize } from '../src/shared/summary'

/** A fake model that keeps aside what it is asked to summarise; «hold» leaves it unanswered. */
let toSummarize: string[] = []
let hold = false
const fake = createServer((req, res) => {
  if (req.url === '/api/tags' || req.url === '/api/ps') return void res.end(JSON.stringify({ models: [] }))
  let body = ''
  req.on('data', (chunk) => (body += chunk))
  req.on('end', () => {
    const asked = JSON.parse(body)
    if (asked.stream) return void res.end(JSON.stringify({ message: { content: 'Va bene.' }, done: true }) + '\n')
    const isSummary = asked.messages[0].content.startsWith('Riassumi')
    if (isSummary) toSummarize.push(asked.messages[1].content)
    if (isSummary && hold) return
    res.end(JSON.stringify({ message: { content: isSummary ? `riassunto ${toSummarize.length}` : '{}' } }))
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

/** What the model would read of the chat `id`, turn by turn. */
const contextOfChat = (id: string) => getConversation(id)!.transcript.map((turn) => turn.content)

test('after Compatta, Rifai and Modifica do not empty the context', async () => {
  const chat = createConversation()
  await write(chat.id, 'Mi chiamo Ada e abito a Parma')
  await write(chat.id, 'Che tempo fa di solito?')
  assert.deepEqual(await compactConversation(chat.id), { ok: true })
  assert.equal(rewindLastTurn(chat.id)?.text, 'Che tempo fa di solito?')
  assert.match(contextOfChat(chat.id)[0], /^Riassunto della chat fin qui/)
  assert.equal(getConversation(chat.id)!.contestoCompatto, true)

  // A turn written after the summary is removed as always, and the summary stays.
  await write(chat.id, 'E in inverno?')
  rewindLastTurn(chat.id)
  assert.equal(contextOfChat(chat.id).length, 2)

  // With the last message removed too, there is nothing left to remember.
  rewindLastTurn(chat.id)
  assert.deepEqual(contextOfChat(chat.id), [])
  assert.equal(getConversation(chat.id)!.contestoCompatto, false)
})

test('a long chat is summarised whole, in parts', async () => {
  const chat = createConversation()
  const conversation = getConversation(chat.id)!
  for (let i = 0; i < 20; i += 1) {
    const role = i % 2 ? 'assistant' : 'user'
    const content = `SEGNO-${i} ${'parola '.repeat(500)}`
    conversation.messages.push({ id: `m${i}`, role, content })
    conversation.transcript.push({ role, content })
  }
  saveConversation(conversation)
  toSummarize = []
  const steps: string[] = []
  assert.deepEqual(await compactConversation(chat.id, (text) => steps.push(text)), { ok: true })
  assert.ok(toSummarize.length > 1)
  const all = toSummarize.join('\n')
  for (let i = 0; i < 20; i += 1) assert.ok(all.includes(`SEGNO-${i} `), `manca il messaggio ${i}`)
  assert.equal(steps.length, toSummarize.length)
  assert.match(contextOfChat(chat.id)[0], /riassunto 1\n\nriassunto 2/)
})

test('the notes of the documents go to the summary, not the raw results', () => {
  const text = textToSummarize([
    { role: 'user', content: 'Riassumi\n\nAppunti del documento: la rata è 300 euro' },
    { role: 'tool', content: '{"content":"grezzo"}' },
    { role: 'user', content: 'sollecito', hidden: true },
    { role: 'assistant', content: 'Fatto.' }
  ])
  assert.match(text, /la rata è 300 euro/)
  assert.doesNotMatch(text, /grezzo|sollecito/)
})

test('Stop stops the summary too, and the chat stays as it was', async () => {
  const chat = createConversation()
  await write(chat.id, 'Una domanda abbastanza lunga da riassumere')
  const earlier = contextOfChat(chat.id)
  hold = true
  const work = compactConversation(chat.id)
  await new Promise((resolve) => setTimeout(resolve, 50))
  stopChat()
  assert.deepEqual(await work, { ok: false, errore: 'Riassunto interrotto.' })
  assert.deepEqual(contextOfChat(chat.id), earlier)
  hold = false
})
