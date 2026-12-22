// The translator for two (`shared/faceToFace.ts`, `main/faceToFace.ts`): one sentence at a time, kept nowhere.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { after, before, test } from 'node:test'
import { translateLine } from '../src/main/faceToFace'
import { data } from '../src/main/storage/state'
import { cleanTranslation, FACE_LANGUAGES, facePrompt, languageOf } from '../src/shared/faceToFace'

/** What the fake Ollama was asked, and what it says. */
const asked: { model: string; messages: { role: string; content: string }[] }[] = []
let reply = '«Where is the station?»'
const server = createServer((req, res) => {
  let body = ''
  req.on('data', (piece) => (body += piece))
  req.on('end', () => {
    if (req.url === '/api/chat') asked.push(JSON.parse(body))
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ message: { role: 'assistant', content: reply }, done: true }))
  })
})
before(async () => {
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready))
  data.settings.ollamaUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  data.settings.defaultModel = 'gemma'
})
after(() => void server.close())

test('a sentence is translated by the usual model, and no chat is made', async () => {
  const chats = data.conversations.length
  assert.deepEqual(await translateLine('Dov’è la stazione?', 'it', 'en'), { ok: true, text: 'Where is the station?' })
  assert.equal(data.conversations.length, chats)
  assert.equal(asked[0].messages.at(-1)?.content, 'Dov’è la stazione?')
  assert.match(asked[0].messages[0].content, /italiano.*inglese/s)
  assert.ok(!JSON.stringify(data).includes('stazione'))
})

test('with a model that is not kept here it does not start', async () => {
  const before = asked.length
  data.settings.defaultModel = 'glm-5:cloud'
  assert.deepEqual(await translateLine('Segreto', 'it', 'en'), { ok: false, reason: 'online' })
  data.settings.defaultModel = 'gemma'
  assert.equal(asked.length, before)
})

test('what comes from the page is checked, and an empty answer is a failure', async () => {
  for (const [text, from, to] of [
    ['', 'it', 'en'],
    ['Ciao', 'it', 'it'],
    ['Ciao', 'xx', 'en'],
    [7, 'it', 'en'],
    ['x'.repeat(5000), 'it', 'en']
  ])
    assert.deepEqual(await translateLine(text, from, to), { ok: false, reason: 'failed' }, String(text).slice(0, 5))
  reply = '   '
  assert.deepEqual(await translateLine('Ciao', 'it', 'en'), { ok: false, reason: 'failed' })
})

test('the translation comes without quotes or a heading, unless the sentence had them', () => {
  assert.equal(cleanTranslation('"Hello"', 'Ciao'), 'Hello')
  assert.equal(cleanTranslation('Traduzione: Hello', 'Ciao'), 'Hello')
  assert.equal(cleanTranslation('"Hello", he said', '«Ciao», disse'), '"Hello", he said')
  assert.equal(cleanTranslation('«Hello»', '«Ciao»'), '«Hello»')
  assert.equal(languageOf('ar')?.rtl, true)
  assert.equal(new Set(FACE_LANGUAGES.map((language) => language.id)).size, FACE_LANGUAGES.length)
  assert.match(facePrompt('it', 'ar'), /arabo/)
})
