import assert from 'node:assert/strict'
import { test } from 'node:test'
import { longReplyChat, noteWindowReply } from '../src/main/longReply'
import type { ChatEvent, Conversation } from '../src/shared/types'

const done = (id: string) => ({ type: 'done', conversation: { id } as Conversation }) as ChatEvent

test('a long answer from the window is announced once', () => {
  noteWindowReply('a', 0)
  assert.equal(longReplyChat(done('a'), 25_000), 'a')
  assert.equal(longReplyChat(done('a'), 26_000), null)
})

test('a short answer, or one the window did not ask for, is not announced', () => {
  noteWindowReply('b', 0)
  assert.equal(longReplyChat(done('b'), 5_000), null)
  assert.equal(longReplyChat(done('c'), 60_000), null)
})

test('an error forgets the answer', () => {
  noteWindowReply('d', 0)
  longReplyChat({ type: 'error', conversationId: 'd', messageId: 'm', message: 'x' } as ChatEvent, 1)
  assert.equal(longReplyChat(done('d'), 60_000), null)
})
