// «Keep» on a side chat (`main/sideChat.ts`): it becomes an ordinary chat and opens; the original is left alone.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { startChat } from '../src/main/chat'
import { createService } from '../src/main/service'
import { createConversation, getConversation, getState, loadStore, saveConversation } from '../src/main/store'
import type { PersistedState } from '../src/shared/types'

// ! The default address is the real Ollama: nothing leaves here.
globalThis.fetch = async () => {
  throw new Error('fetch failed')
}

loadStore()
const service = createService(() => {})

/** A chat with one question and one answer, open on screen. */
function original() {
  const chat = createConversation({})
  chat.title = 'Il faro'
  chat.messages = [
    { id: 'q', role: 'user', content: 'Come funziona un faro?' },
    { id: 'r', role: 'assistant', content: 'Una lente raccoglie la luce.' }
  ]
  saveConversation(chat)
  return chat
}

test('keeping a side chat with a question makes it an ordinary chat, titled by the question, and opens it', async () => {
  const source = original()
  await service.apriMargine({ id: source.id, messageId: 'r' }, { remoto: false })
  const side = getState().conversations.find((chat) => chat.temporary && chat.continuedFrom?.id === source.id)
  assert.ok(side)
  side.messages.push({ id: 'sq', role: 'user', content: 'Che vuol dire lente?' })
  saveConversation(side)
  const state = (await service.tieniMargine({ id: side.id }, { remoto: false })) as PersistedState
  const kept = getConversation(side.id)
  assert.equal(kept?.temporary, undefined)
  assert.equal(kept?.title, 'Che vuol dire lente?')
  assert.equal(kept?.continuedFrom?.id, source.id)
  assert.equal(state.activeId, side.id)
  // The original has the messages and the title it had.
  assert.equal(getConversation(source.id)?.messages.length, 2)
  assert.equal(getConversation(source.id)?.title, 'Il faro')
})

test('a side chat with no question, or an ordinary chat, is not kept', async () => {
  const source = original()
  await service.apriMargine({ id: source.id, messageId: 'r' }, { remoto: false })
  const side = getState().conversations.find((chat) => chat.temporary && chat.continuedFrom?.id === source.id)
  assert.ok(side)
  await service.tieniMargine({ id: side.id }, { remoto: false })
  assert.equal(getConversation(side.id)?.temporary, true)
  await service.tieniMargine({ id: source.id }, { remoto: false })
  assert.equal(getConversation(source.id)?.title, 'Il faro')
})

test('writing in a chat that another device had left keeps the side chat next to it', async () => {
  const source = original()
  await service.apriMargine({ id: source.id, messageId: 'r' }, { remoto: false })
  const side = getState().conversations.find((chat) => chat.temporary && chat.continuedFrom?.id === source.id)
  assert.ok(side)
  // The phone opened another chat, then asked beside it: the computer still shows the first one.
  const other = createConversation({ attiva: false })
  getState().activeId = other.id
  const request = { conversationId: source.id, userId: 'u', assistantId: 'a', text: 'E di notte?' }
  await startChat(() => {}, { ...request, mode: 'chat', model: 'nessuno', webSearch: false })
  assert.equal(getState().activeId, source.id)
  assert.ok(getConversation(side.id))
})
