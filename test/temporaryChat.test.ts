// The temporary chat: never on disk, gone when another chat opens, and not brought back by late work.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  createConversation,
  deleteConversation,
  exportArchive,
  getConversation,
  getState,
  loadStore,
  saveConversation,
  setActive
} from '../src/main/store'
import { filePath, readData } from '../src/main/storage/disk'

loadStore()

test('a temporary chat is not written to disk or to a backup', () => {
  const normal = createConversation()
  normal.messages.push({ id: 'n', role: 'user', content: 'resta' } as never)
  saveConversation(normal)
  const temporary = createConversation({ temporary: true })
  temporary.messages.push({ id: 't', role: 'user', content: 'segreto' } as never)
  saveConversation(temporary)
  assert.equal(getState().activeId, temporary.id)
  const onDisk = readData(filePath())
  assert.equal(
    onDisk?.conversations.some((chat) => chat.id === temporary.id),
    false
  )
  assert.equal(
    onDisk?.conversations.some((chat) => chat.id === normal.id),
    true
  )
  // The active chat on disk is one that exists there.
  assert.notEqual(onDisk?.activeId, temporary.id)
  assert.equal(
    exportArchive().conversations.some((chat) => chat.id === temporary.id),
    false
  )
})

test('opening another chat lets the temporary one go, and late work does not bring it back', () => {
  const normal = createConversation()
  const temporary = createConversation({ temporary: true })
  setActive(normal.id)
  assert.equal(getConversation(temporary.id), null)
  saveConversation(temporary)
  assert.equal(getConversation(temporary.id), null)
})

test('a new chat also lets the temporary one go, and deleting it keeps nothing', () => {
  const first = createConversation({ temporary: true })
  const next = createConversation()
  assert.equal(getConversation(first.id), null)
  const second = createConversation({ temporary: true })
  second.messages.push({ id: 'm', role: 'user', content: 'x' } as never)
  saveConversation(second)
  deleteConversation(second.id)
  assert.equal(getState().trash?.some((entry) => entry.chat.id === second.id) ?? false, false)
  assert.ok(next)
})
