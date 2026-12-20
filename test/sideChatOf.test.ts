import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sideChatOf } from '../src/shared/sideChat'
import type { Conversation, PersistedState } from '../src/shared/types'

/** A minimal chat; the fields these tests do not read are left out. */
function chat(id: string, extra: Partial<Conversation> = {}): Conversation {
  return { id, title: id, messages: [], ...extra } as Conversation
}

/** A state with these chats, open on `activeId`. */
function stateOf(conversations: Conversation[], activeId: string): PersistedState {
  return { conversations, activeId } as PersistedState
}

test('the side chat of the open chat is the temporary one that continues from it', () => {
  const side = chat('s', { temporary: true, continuedFrom: { id: 'a', title: 'A', summary: 'x' } })
  assert.equal(sideChatOf(stateOf([chat('a'), side], 'a'), 'a'), side)
})

test('another chat, an ordinary continuation or no state give no side chat', () => {
  const ordinary = chat('c', { continuedFrom: { id: 'a', title: 'A', summary: 'x' } })
  const other = chat('s', { temporary: true, continuedFrom: { id: 'b', title: 'B', summary: 'x' } })
  assert.equal(sideChatOf(stateOf([chat('a'), ordinary, other], 'a'), 'a'), null)
  assert.equal(sideChatOf(null, 'a'), null)
  assert.equal(sideChatOf(stateOf([], 'a'), undefined), null)
})
