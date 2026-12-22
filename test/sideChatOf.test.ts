import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cardWaiting, keptTitle, opensBeside, panelChat, sideChatOf } from '../src/shared/sideChat'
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

test('a kept side chat takes its first question, on one line and cut to 80 characters, as its title', () => {
  const side = chat('s', {
    title: 'A margine di «A»',
    messages: [
      { id: 'u1', role: 'user', content: 'Che vuol dire\n  lente?' },
      { id: 'a1', role: 'assistant', content: 'Una lente piega i raggi.' },
      { id: 'u2', role: 'user', content: 'E il faro?' }
    ] as Conversation['messages']
  })
  assert.equal(keptTitle(side), 'Che vuol dire lente?')
  const long = chat('l', {
    messages: [{ id: 'u', role: 'user', content: 'x'.repeat(2000) }] as Conversation['messages']
  })
  assert.equal(keptTitle(long).length, 80)
})

test('a side chat with no question yet keeps the title it had', () => {
  assert.equal(keptTitle(chat('s', { title: 'A margine di «A»' })), 'A margine di «A»')
})

test('a chat opened to the side shows beside the open one, and never beside itself', () => {
  const state = stateOf([chat('a'), chat('b')], 'a')
  assert.deepEqual(panelChat(state, 'a', { id: 'b' }), { kind: 'beside', chat: state.conversations[1] })
  assert.equal(panelChat(state, 'b', { id: 'b' }), null)
  assert.equal(panelChat(state, 'a', { id: 'gone' }), null)
  assert.equal(panelChat(state, 'a', null), null)
})

test('the last one opened wins: a side question asked later covers the chat beside, one asked before does not', () => {
  const side = chat('s', { temporary: true, continuedFrom: { id: 'a', title: 'A', summary: 'x' } })
  const state = stateOf([chat('a'), chat('b'), side], 'a')
  assert.equal(panelChat(state, 'a', { id: 'b' })?.kind, 'aside')
  assert.equal(panelChat(state, 'a', { id: 'b', over: 's' })?.kind, 'beside')
  assert.equal(panelChat(state, 'a', null)?.chat.id, 's')
})

test('only an ordinary chat that is not the open one opens to the side', () => {
  assert.equal(opensBeside(chat('b'), 'a'), true)
  assert.equal(opensBeside(chat('a'), 'a'), false)
  assert.equal(opensBeside(chat('b'), null), false)
  assert.equal(opensBeside(chat('b', { temporary: true }), 'a'), false)
  assert.equal(opensBeside(chat('b', { repoId: 'r' }), 'a'), false)
})

test('an answer with a card is told apart: its buttons work only in the open chat', () => {
  const plain = { id: 'a', role: 'assistant', content: 'Ciao' } as Conversation['messages'][number]
  assert.equal(cardWaiting(plain), false)
  assert.equal(cardWaiting({ ...plain, plan: { state: 'proposed', steps: [] } } as never), true)
  assert.equal(cardWaiting({ ...plain, plan: { state: 'done', steps: [] } } as never), false)
  assert.equal(cardWaiting({ ...plain, pdf: {} } as never), true)
  assert.equal(cardWaiting({ ...plain, calendarEvent: {} } as never), true)
})
