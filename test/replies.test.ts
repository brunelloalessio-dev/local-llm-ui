// Checks a reply while it is being written: what is in progress, Stop, repeated pieces, titles and
// who falls behind. Uses a fake Ollama.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { after, before, test } from 'node:test'
import { replyInProgress, startChat, stopChat } from '../src/main/chat'
import { homeAddress } from '../src/main/mdnsAnnouncer'
import { readFrom, publish, latestNumber } from '../src/main/eventStream'
import { createConversation, getConversation, loadStore, renameConversation, updateSettings } from '../src/main/store'
import { setEntry, appendChunk } from '../src/shared/streamChunks'
import type { ChatEvent, ChatStart } from '../src/shared/types'

/** A fake Ollama that writes half a reply and waits to be told to finish. */
let finish: () => void = () => {}
/** The reasoning that arrives before the reply, if any. */
let thinking = ''
/** What it answers to one-shot requests: follow-ups, memory, title. */
let tail = '{}'
const fake = createServer((req, res) => {
  if (req.url === '/api/tags') return void res.end(JSON.stringify({ models: [{ name: 'm' }] }))
  if (req.url === '/api/ps') return void res.end(JSON.stringify({ models: [{ name: 'm' }] }))
  let body = ''
  req.on('data', (chunk) => (body += chunk))
  req.on('end', () => {
    if (JSON.parse(body).stream === false) return void res.end(JSON.stringify({ message: { content: tail } }))
    if (thinking) res.write(JSON.stringify({ message: { thinking: thinking } }) + '\n')
    res.write(JSON.stringify({ message: { content: 'Mezza ' } }) + '\n')
    finish = () => res.end(JSON.stringify({ message: { content: 'risposta' }, done: true }) + '\n')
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

/** A simple question in a chat; `n` keeps the message ids apart. */
function question(conversationId: string, n: number): ChatStart {
  return {
    conversationId,
    userId: `u${n}`,
    assistantId: `a${n}`,
    text: 'ciao',
    mode: 'chat',
    model: 'm',
    webSearch: false
  }
}

/** Waits up to 2 seconds for a condition, and fails if it never comes true. */
async function until(condition: () => boolean) {
  for (let attempt = 0; attempt < 200 && !condition(); attempt += 1) await new Promise((r) => setTimeout(r, 10))
  assert.ok(condition())
}

test('while writing it is known which reply is in progress, and at the end no longer', async () => {
  const events: ChatEvent[] = []
  const chat = createConversation()
  const work = startChat((event) => events.push(event), question(chat.id, 1))
  await until(() => events.some((e) => e.type === 'token'))
  assert.deepEqual(replyInProgress(), { conversationId: chat.id, messageId: 'a1' })
  assert.equal(events.findIndex((e) => e.type === 'inizio') < events.findIndex((e) => e.type === 'token'), true)
  finish()
  await work
  assert.equal(replyInProgress(), null)
  assert.deepEqual(
    events.filter((e) => e.type === 'done' || e.type === 'coda').map((e) => e.type),
    ['done', 'coda']
  )
})

test('after Stop the computer is free at once', async () => {
  const events: ChatEvent[] = []
  const chat = createConversation()
  const work = startChat((event) => events.push(event), question(chat.id, 2))
  await until(() => events.some((e) => e.type === 'token'))
  stopChat()
  assert.equal(replyInProgress(), null)
  await work
  assert.ok(events.some((e) => e.type === 'aborted'))
})

test('the start is a picture of that moment, and repeated pieces do not double the text', async () => {
  const events: ChatEvent[] = []
  const chat = createConversation()
  const work = startChat((event) => events.push(event), question(chat.id, 3))
  await until(() => events.some((e) => e.type === 'token'))
  finish()
  await work
  const start = events.find((e) => e.type === 'inizio')
  assert.equal(start?.type === 'inizio' && start.conversation.messages.at(-1)?.content, '')
  const chunks = events.filter((e) => e.type === 'token')
  // Applies every piece received to a text, as a screen that already has part of it would.
  const apply = (text: string) => chunks.reduce((t, e) => appendChunk(t, e.delta, e.da), text)
  assert.equal(apply(''), 'Mezza risposta')
  assert.equal(apply('Mezza risposta'), 'Mezza risposta')
  assert.equal(apply('Mezz'), 'Mezza risposta')
  assert.deepEqual(setEntry(['a'], 'a', 0), ['a'])
  assert.deepEqual(setEntry(['a'], 'b', 1), ['a', 'b'])
})

test('the model chooses the title at the first exchange, one written by hand stays', async () => {
  tail = '{"titolo":"Saluti del mattino"}'
  /**
   * Gets one reply in a chat.
   *
   * @param id Chat.
   * @param n Number for the message ids.
   * @param whileWriting Run while the reply is half written.
   * @returns The `coda` event, with the title if any.
   */
  const getReply = async (id: string, n: number, whileWriting = () => {}) => {
    const events: ChatEvent[] = []
    const work = startChat((event) => events.push(event), question(id, n))
    await until(() => events.some((e) => e.type === 'token'))
    whileWriting()
    finish()
    await work
    return events.find((e) => e.type === 'coda')
  }
  const chat = createConversation()
  const first = await getReply(chat.id, 10)
  assert.equal(first?.type === 'coda' && first.titolo, 'Saluti del mattino')
  assert.equal(getConversation(chat.id)?.title, 'Saluti del mattino')

  tail = '{"titolo":"Un altro titolo"}'
  await getReply(chat.id, 11)
  assert.equal(getConversation(chat.id)?.title, 'Saluti del mattino')

  const mine = createConversation()
  await getReply(mine.id, 12, () => renameConversation(mine.id, 'Scelto da me'))
  assert.equal(getConversation(mine.id)?.title, 'Scelto da me')
  tail = '{}'
})

test('who falls behind gets the starting point and understands that pieces were lost', () => {
  const startingPoint = latestNumber()
  for (let i = 0; i < 600; i += 1) publish({ type: 'activity', conversationId: 'x', text: String(i) })
  assert.deepEqual(readFrom(-1).items, [])
  assert.equal(readFrom(startingPoint).items.length, 500)
  assert.ok(readFrom(startingPoint).primo > startingPoint + 1)
})

test('for lume.local Wi-Fi is preferred to the VPN', () => {
  // A fake network card with one IPv4 address.
  const card = (address: string) => [
    { address, family: 'IPv4' as const, internal: false, netmask: '', mac: '', cidr: null }
  ]
  assert.equal(homeAddress({ utun4: card('100.64.0.2'), en0: card('192.168.1.20') }), '192.168.1.20')
  assert.equal(homeAddress({ en0: card('169.254.1.1') }), null)
})

test('of a reasoning it keeps how long it lasted, of a reply without one it does not', async () => {
  /** Gets one reply and returns how many seconds of reasoning were saved with it. */
  const secondsFor = async (n: number) => {
    const events: ChatEvent[] = []
    const chat = createConversation()
    const work = startChat((event) => events.push(event), question(chat.id, n))
    await until(() => events.some((e) => e.type === 'token'))
    finish()
    await work
    return getConversation(chat.id)?.messages.at(-1)?.ragionato
  }
  thinking = 'Ci penso.'
  assert.equal(await secondsFor(90), 1)
  thinking = ''
  assert.equal(await secondsFor(91), undefined)
})
