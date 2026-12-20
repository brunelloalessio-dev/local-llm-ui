import { test } from 'node:test'
import assert from 'node:assert/strict'
import { repairChats } from '../src/shared/chatRepair'
import { compactPages } from '../src/shared/retention'

test('a chat with no transcript or messages gets empty lists and keeps its title', () => {
  const [chat] = repairChats([{ id: 'a', title: 'Casa', mode: 'chat', model: 'm', createdAt: 5, updatedAt: 6 }])
  assert.equal(chat.title, 'Casa')
  assert.deepEqual(chat.transcript, [])
  assert.deepEqual(chat.messages, [])
  assert.equal(compactPages(chat.transcript), false)
})

test('entries that are not chats are dropped, the others stay in order', () => {
  const kept = repairChats([null, 'x', 4, { title: 'no id' }, { id: 'b' }, { id: 'c', messages: [] }])
  assert.deepEqual(
    kept.map((chat) => chat.id),
    ['b', 'c']
  )
})

test('messages and transcript lose entries that are not objects with a role', () => {
  const [chat] = repairChats([
    {
      id: 'a',
      messages: [null, { id: 'm1', role: 'user', content: 'ciao' }, 7, {}],
      transcript: [{ role: 'user', content: 'ciao' }, null, { content: 'no role' }, 'x']
    }
  ])
  assert.equal(chat.messages.length, 1)
  assert.equal(chat.transcript.length, 1)
})

test('wrong types in the simple fields fall back to defaults', () => {
  const [chat] = repairChats([
    { id: 'a', title: 5, mode: 'strano', model: null, webSearch: 'si', createdAt: 'x', updatedAt: NaN }
  ])
  assert.equal(typeof chat.title, 'string')
  assert.equal(chat.mode, 'chat')
  assert.equal(chat.webSearch, false)
  assert.equal(typeof chat.createdAt, 'number')
  assert.ok(Number.isFinite(chat.updatedAt))
})

test('a list that is not an array gives no chats', () => {
  assert.deepEqual(repairChats(undefined), [])
  assert.deepEqual(repairChats({ id: 'a' }), [])
})
