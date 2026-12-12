// The bin of deleted chats: what stays, for how long, and what a restore brings back.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { daysLeftInTrash, purgedTrash, trashLines } from '../src/shared/trash'
import { TRASH_DAYS, TRASH_MAX } from '../src/shared/limits'
import {
  createConversation,
  deleteConversation,
  emptyTrash,
  eraseFromTrash,
  getConversation,
  getState,
  loadStore,
  restoreConversation,
  saveConversation
} from '../src/main/store'
import type { TrashedChat } from '../src/shared/trash'

loadStore()
const DAY = 86_400_000

/** A bin entry made `daysAgo` days ago. */
function entry(id: string, daysAgo: number, now: number): TrashedChat {
  const chat = createConversation({ attiva: false })
  chat.id = id
  return { at: now - daysAgo * DAY, chat }
}

test('the bin lets go of what is a week old and keeps the newest up to the limit', () => {
  const now = Date.now()
  const kept = purgedTrash([entry('old', TRASH_DAYS + 1, now), entry('new', 1, now), entry('mid', 3, now)], now)
  assert.deepEqual(
    kept.map((item) => item.chat.id),
    ['new', 'mid']
  )
  const many = Array.from({ length: TRASH_MAX + 5 }, (_, index) => entry(`c${index}`, 0, now + index))
  assert.equal(purgedTrash(many, now + TRASH_MAX + 5).length, TRASH_MAX)
})

test('the days left count down and never go under one', () => {
  const now = Date.now()
  assert.equal(daysLeftInTrash(now, now), TRASH_DAYS)
  assert.equal(daysLeftInTrash(now - 2 * DAY, now), TRASH_DAYS - 2)
  assert.equal(daysLeftInTrash(now - 10 * DAY, now), 1)
  assert.deepEqual(trashLines([entry('x', 0, now)])[0].messages, 0)
})

test('a deleted chat with messages goes to the bin and comes back with its messages', () => {
  const chat = createConversation({ attiva: false })
  chat.messages.push({ id: 'm1', role: 'user', content: 'ciao' } as never)
  saveConversation(chat)
  deleteConversation(chat.id)
  assert.equal(getConversation(chat.id), null)
  assert.equal(
    getState().trash?.some((item) => item.chat.id === chat.id),
    true
  )
  // Work that ends after the deletion must not bring it back by itself.
  saveConversation(chat)
  assert.equal(getConversation(chat.id), null)
  restoreConversation(chat.id)
  assert.equal(getConversation(chat.id)?.messages.length, 1)
  assert.equal(
    getState().trash?.some((item) => item.chat.id === chat.id),
    false
  )
})

test('an empty chat is not kept in the bin, and the bin can be erased one chat or all at once', () => {
  const empty = createConversation({ attiva: false })
  deleteConversation(empty.id)
  assert.equal(getState().trash?.some((item) => item.chat.id === empty.id) ?? false, false)

  const chat = createConversation({ attiva: false })
  chat.messages.push({ id: 'm2', role: 'user', content: 'x' } as never)
  saveConversation(chat)
  deleteConversation(chat.id)
  eraseFromTrash(chat.id)
  assert.equal(getState().trash?.length, 0)
  emptyTrash()
  assert.deepEqual(getState().trash, [])
})
