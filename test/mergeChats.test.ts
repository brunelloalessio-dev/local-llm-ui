// Checks the joining of two chats (`shared/mergeChats.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { canJoin, mergedChat } from '../src/shared/mergeChats'
import { turnsFromSummary } from '../src/shared/summary'
import type { Conversation, UiMessage } from '../src/shared/types'

/** A chat with one question and one answer. */
function chat(id: string, extra: Partial<Conversation> = {}): Conversation {
  return {
    id,
    title: id,
    mode: 'chat',
    model: `model-${id}`,
    webSearch: false,
    createdAt: 1,
    updatedAt: 1,
    messages: [
      { id: `${id}-q`, role: 'user', content: 'domanda' },
      { id: `${id}-a`, role: 'assistant', content: 'risposta' }
    ],
    transcript: [
      { role: 'user', content: 'domanda' },
      { role: 'assistant', content: 'risposta' }
    ],
    ...extra
  } as Conversation
}

test('the second chat goes at the end, and the first keeps its own settings', () => {
  const result = mergedChat(chat('a', { contestoToken: 90 }), chat('b'), 5)
  assert.equal(result.model, 'model-a')
  assert.equal(result.updatedAt, 5)
  assert.equal(result.contestoToken, undefined)
  assert.deepEqual(
    result.messages.map((message) => message.id),
    ['a-q', 'a-a', 'b-q', 'b-a']
  )
  assert.equal(result.transcript.length, 4)
})

test('a card still open does not come across as open', () => {
  const source = chat('b')
  source.messages[1].timer = { state: 'running' } as UiMessage['timer']
  const result = mergedChat(chat('a'), source, 5)
  assert.equal(result.messages[3].timer?.state, 'cancelled')
  assert.equal(source.messages[1].timer?.state, 'running')
})

test('a pinned chat added to another keeps it from expiring', () => {
  assert.equal(mergedChat(chat('a'), chat('b', { fissata: true }), 5).fissata, true)
  assert.equal(mergedChat(chat('a'), chat('b'), 5).fissata, undefined)
})

test('some chats cannot be joined', () => {
  assert.equal(canJoin(chat('a'), chat('b')), true)
  assert.equal(canJoin(chat('a'), chat('a')), false)
  assert.equal(canJoin(chat('a'), chat('b', { temporary: true })), false)
  assert.equal(canJoin(chat('a', { repoId: 'r' }), chat('b')), false)
  assert.equal(canJoin(chat('a'), chat('b', { telegramId: '1' })), false)
  assert.equal(canJoin(chat('a'), chat('b', { messages: [] })), false)
  assert.equal(canJoin(chat('a'), chat('b', { transcript: turnsFromSummary('prima') })), false)
})
