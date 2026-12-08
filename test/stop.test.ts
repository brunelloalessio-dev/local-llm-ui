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
let mode: 'testo' | 'meta' | 'errore' | 'ricerche' = 'testo'
let rounds = 0
const fake = createServer((req, res) => {
  if (req.url === '/api/tags' || req.url === '/api/ps') return void res.end(JSON.stringify({ models: [] }))
  let body = ''
  req.on('data', (chunk) => (body += chunk))
  req.on('end', () => {
    if (JSON.parse(body).stream === false) return void res.end(JSON.stringify({ message: { content: '{}' } }))
    if (mode === 'meta')
      return void res.write(JSON.stringify({ message: { content: 'Il primo punto è questo' } }) + '\n')
    if (mode === 'errore') {
      res.write(JSON.stringify({ message: { content: 'Quasi' } }) + '\n')
      return void res.end(JSON.stringify({ error: 'out of memory' }) + '\n')
    }
    if (mode === 'ricerche' && rounds++ === 0) {
      const tool_calls = [0, 1, 2].map((index) => ({
        index,
        function: { name: 'web_search', arguments: { query: `q${index}` } }
      }))
      return void res.end(JSON.stringify({ message: { content: 'Cerco.', tool_calls }, done: true }) + '\n')
    }
    res.end(JSON.stringify({ message: { content: 'ok' }, done: true }) + '\n')
  })
})

// Folder of the fake Python and the file where it notes each start.
const folder = mkdtempSync(join(tmpdir(), 'lume-python-'))
const starts = join(folder, 'avviate')

before(async () => {
  await new Promise<void>((ready) => fake.listen(0, '127.0.0.1', ready))
  loadStore()
  updateSettings({ ollamaUrl: `http://127.0.0.1:${(fake.address() as AddressInfo).port}` })
  // A fake, slow Python that notes every time it starts. On Windows a script is not executable.
  if (process.platform === 'win32') return
  const python = join(folder, 'python3')
  writeFileSync(python, `#!/bin/sh\necho x >> '${starts}'\nexec sleep 30\n`)
  chmodSync(python, 0o755)
  updateSettings({ pythonPath: python })
})
after(() => {
  fake.closeAllConnections()
  fake.close()
})

/** Waits for `ms` milliseconds. */
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
/** Waits up to 3 seconds for a condition, and fails if it never comes true. */
async function until(condition: () => boolean) {
  for (let attempt = 0; attempt < 300 && !condition(); attempt += 1) await wait(10)
  assert.ok(condition())
}

let n = 0
/** A question with new message ids each time. */
function question(conversationId: string, text: string, webSearch = false): ChatStart {
  n += 1
  return { conversationId, userId: `u${n}`, assistantId: `a${n}`, text, mode: 'chat', model: 'm', webSearch }
}

/** The roles of the context of a chat, in order. */
const roles = (id: string) => getConversation(id)!.transcript.map((turn) => turn.role)

test('after Stop the model remembers the half reply', async () => {
  mode = 'meta'
  const chat = createConversation()
  const events: ChatEvent[] = []
  const work = startChat((event) => events.push(event), question(chat.id, 'Elenca tre punti'))
  await until(() => events.some((e) => e.type === 'token'))
  stopChat()
  await work
  mode = 'testo'
  assert.deepEqual(roles(chat.id), ['user', 'assistant'])
  assert.equal(getConversation(chat.id)!.transcript[1].content, 'Il primo punto è questo')
  assert.equal(events.filter((e) => e.type === 'aborted').length, 1)
})

test('deleting the chat that is answering stops it, and «Annulla» brings it back', async () => {
  mode = 'meta'
  const service = createService(() => {})
  const chat = createConversation()
  const events: ChatEvent[] = []
  const work = startChat((event) => events.push(event), question(chat.id, 'Elenca tre punti'))
  await until(() => events.some((e) => e.type === 'token'))
  service.deleteConversation({ id: chat.id }, { remoto: true })
  await work
  mode = 'testo'
  assert.equal(getConversation(chat.id), null)
  service.ripristinaConversazione({ id: chat.id }, { remoto: true })
  assert.equal(getConversation(chat.id)?.messages.at(-1)?.content, 'Il primo punto è questo')
})

test('even after an error halfway, what can be read stays', async () => {
  mode = 'errore'
  const chat = createConversation()
  await startChat(() => {}, question(chat.id, 'Racconta'))
  mode = 'testo'
  assert.equal(getConversation(chat.id)!.messages.at(-1)?.content, 'Quasi')
  assert.equal(getConversation(chat.id)!.transcript.at(-1)?.content, 'Quasi')
})

test(
  'Stop during the search closes at once and does not start the others',
  { skip: process.platform === 'win32' },
  async () => {
    mode = 'ricerche'
    rounds = 0
    const chat = createConversation()
    const events: ChatEvent[] = []
    const work = startChat((event) => events.push(event), question(chat.id, 'prima domanda', true))
    await until(() => existsSync(starts))
    const since = Date.now()
    stopChat()
    // It closes in the same instant: the next message finds the context in order.
    assert.ok(events.some((e) => e.type === 'aborted'))
    await startChat(() => {}, question(chat.id, 'seconda domanda'))
    await work
    assert.ok(Date.now() - since < 5000)
    assert.equal(readFileSync(starts, 'utf8').trim().split('\n').length, 1)
    assert.deepEqual(roles(chat.id), ['user', 'assistant', 'user', 'assistant'])
    assert.equal(getConversation(chat.id)!.transcript[1].content, 'Cerco.')
  }
)
