// Checks the bookmarks: the operation, the list and how the ⌘K palette finds them.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { paletteItems } from '../src/renderer/src/components/palette/paletteItems'
import { listBookmarks } from '../src/shared/bookmarks'
import { createService } from '../src/main/service'
import { createConversation, loadStore } from '../src/main/store'

loadStore()
const service = createService(() => {})
const fromOutside = { remoto: true }

test('a message gets a bookmark and loses it; a wrong value or id changes nothing', () => {
  const chat = createConversation()
  chat.title = 'Viaggio'
  chat.messages = [
    { id: 'u', role: 'user', content: 'Ciao' },
    { id: 'a', role: 'assistant', content: 'Il volo parte\nalle nove' }
  ]
  const mark = (messageId: string, starred: unknown) =>
    service.segnaMessaggio({ conversationId: chat.id, messageId, starred }, fromOutside)
  mark('a', true)
  assert.equal(chat.messages[1].starred, true)
  mark('a', 'true')
  assert.equal(chat.messages[1].starred, undefined)
  mark('a', true)
  mark('zzz', true)
  assert.equal(chat.messages[0].starred, undefined)
  const found = listBookmarks([chat])
  assert.equal(found.length, 1)
  assert.equal(found[0].text, 'Il volo parte alle nove')
  assert.equal(listBookmarks([chat], 'viaggio').length, 1)
  assert.equal(listBookmarks([chat], 'altro').length, 0)

  const opened: string[] = []
  const word = paletteItems([chat], [], 'segn', (id) => opened.push(id), 'Senza titolo', 'Segnalibri')
  assert.equal(word.filter((line) => line.id.startsWith('bookmark-')).length, 1)
  const byText = paletteItems([chat], [], 'volo', (id) => opened.push(id), 'Senza titolo', 'Segnalibri')
  const line = byText.find((item) => item.id.startsWith('bookmark-'))
  assert.ok(line)
  line.run()
  assert.deepEqual(opened, [chat.id])
})

test('keeping an earlier version swaps it with the one in the chat, and the model remembers it', () => {
  const chat = createConversation()
  chat.transcript = [
    { role: 'user', content: 'Domanda' },
    { role: 'assistant', content: 'Nuova' }
  ]
  chat.messages = [
    { id: 'u', role: 'user', content: 'Domanda' },
    { id: 'a', role: 'assistant', content: 'Nuova', modello: 'm2', versioni: [{ content: 'Vecchia', modello: 'm1' }] }
  ]
  const keep = (index: unknown) =>
    service.tieniVersione({ conversationId: chat.id, messageId: 'a', index }, fromOutside)
  keep('0')
  keep(5)
  assert.equal(chat.messages[1].content, 'Nuova')
  keep(0)
  assert.equal(chat.messages[1].content, 'Vecchia')
  assert.equal(chat.messages[1].modello, 'm1')
  assert.deepEqual(chat.messages[1].versioni, [
    {
      content: 'Nuova',
      modello: 'm2',
      thinking: undefined,
      traces: undefined,
      plan: undefined,
      ragionato: undefined,
      error: undefined
    }
  ])
  assert.equal(chat.transcript[1].content, 'Vecchia')
  keep(0)
  assert.equal(chat.messages[1].content, 'Nuova')
})
