import assert from 'node:assert/strict'
import { test } from 'node:test'
import { queuedStep } from '../src/shared/queuedSend'

const base = { waitingChat: 'a', openChat: 'a', online: false, hasContent: true }

test('a waiting message leaves only when the server is back in the same chat', () => {
  assert.equal(queuedStep(base), 'wait')
  assert.equal(queuedStep({ ...base, online: true }), 'send')
  assert.equal(queuedStep({ ...base, waitingChat: null, online: true }), 'wait')
})

test('a waiting message is dropped when the chat changes or the box is emptied', () => {
  assert.equal(queuedStep({ ...base, openChat: 'b', online: true }), 'drop')
  assert.equal(queuedStep({ ...base, hasContent: false, online: true }), 'drop')
})
