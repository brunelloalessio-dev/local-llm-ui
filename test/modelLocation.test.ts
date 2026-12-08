// Checks where a chat goes. With Ollama Cloud the server is on this computer but the chat leaves it:
// the instructions to the model and the warning before sending a file of the computer must know.
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { dialog, type BrowserWindow } from 'electron'
import { startChat } from '../src/main/chat'
import { inspectPaths } from '../src/main/computerFiles'
import { ollamaStatus } from '../src/main/ollama'
import { createConversation, getSettings, loadStore, updateSettings } from '../src/main/store'
import type { ChatEvent } from '../src/shared/types'

const MODELS = [
  { name: 'qui:7b' },
  { name: 'grande:120b-cloud' },
  // The name says nothing: only Ollama says that it is remote.
  { name: 'segretario:latest', remote_model: 'enorme:1t', remote_host: 'https://ollama.com:443' }
]
// Model and system prompt of every streamed request.
const replies: { model: string; system: string }[] = []

const fake = createServer((req, res) => {
  if (req.url === '/api/tags') return void res.end(JSON.stringify({ models: MODELS }))
  if (req.url === '/api/ps') return void res.end(JSON.stringify({ models: [] }))
  let body = ''
  req.on('data', (chunk) => (body += chunk))
  req.on('end', () => {
    const request = JSON.parse(body)
    if (request.stream === false) return void res.end(JSON.stringify({ message: { content: '{}' } }))
    replies.push({ model: request.model, system: request.messages[0].content })
    res.end(JSON.stringify({ message: { content: 'ok' }, done: true }) + '\n')
  })
})

const folder = mkdtempSync(join(tmpdir(), 'lume-dove-'))
const note = join(folder, 'nota.txt')
writeFileSync(note, 'pane 3 euro')

// A fake permission box: it keeps the text of the warning and always presses «cancel».
let warning = ''
Object.assign(dialog, {
  showMessageBox: async (_window: unknown, options: { detail?: string }) => {
    warning = options.detail || ''
    return { response: 2 }
  }
})

before(async () => {
  await new Promise<void>((ready) => fake.listen(0, '127.0.0.1', ready))
  loadStore()
  updateSettings({ ollamaUrl: `http://127.0.0.1:${(fake.address() as AddressInfo).port}`, defaultModel: 'qui:7b' })
})
after(() => {
  fake.closeAllConnections()
  fake.close()
  rmSync(folder, { recursive: true, force: true })
})

test('the status says which models Ollama runs elsewhere', async () => {
  const status = await ollamaStatus(getSettings())
  assert.deepEqual(status.remoti, ['segretario:latest'])
  assert.equal(status.models.length, 3)
})

test('before sending a file it warns according to the model of the chat', async () => {
  /** Pastes the file in a message for this model, and returns the warning shown. */
  const paste = async (model: string) => {
    warning = ''
    await inspectPaths({} as BrowserWindow, note, { documenti: [], foto: false }, model)
    return warning
  }
  assert.doesNotMatch(await paste('qui:7b'), /uscirà/)
  for (const model of ['grande:120b-cloud', 'segretario', 'segretario:latest']) {
    assert.match(await paste(model), /Il modello è su Ollama Cloud: il contenuto uscirà/, model)
  }
  // With no indication, the model of new chats counts.
  updateSettings({ defaultModel: 'grande:120b-cloud' })
  assert.match(await paste(''), /uscirà/)
  updateSettings({ defaultModel: 'qui:7b' })
})

test('the instructions do not promise a model at home if the chat leaves, and stay the same', async () => {
  /** Sends «ciao» and returns the activity lines shown while answering. */
  const ask = async (conversationId: string, model: string, n: number) => {
    const events: ChatEvent[] = []
    await startChat((event) => events.push(event), {
      conversationId,
      userId: `u${n}`,
      assistantId: `a${n}`,
      text: 'ciao',
      mode: 'chat',
      model,
      webSearch: false
    })
    return events.flatMap((event) => (event.type === 'activity' ? [event.text] : []))
  }
  let n = 0
  for (const model of ['qui:7b', 'grande:120b-cloud', 'segretario:latest']) {
    const chat = createConversation()
    replies.length = 0
    const steps = await ask(chat.id, model, ++n)
    await ask(chat.id, model, ++n)
    assert.equal(replies.length, 2, model)
    assert.equal(replies[0].system, replies[1].system, model)
    const atHome = model === 'qui:7b'
    assert.equal(/gira sul computer/.test(replies[0].system), atHome, model)
    // Only a model from here is loaded on this computer.
    assert.equal(
      steps.some((step) => /Lo carico adesso/.test(step)),
      atHome,
      model
    )
  }
})
