// Checks branching a chat: the copy stops at the chosen answer, in the screen and in the model's context.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createConversation, forkConversation, getConversation, loadStore, saveConversation } from '../src/main/store'

/** A chat with two exchanges. */
function twoTurns() {
  const chat = createConversation()
  chat.messages = [
    { id: 'u1', role: 'user', content: 'Prima' },
    { id: 'a1', role: 'assistant', content: 'Risposta uno' },
    { id: 'u2', role: 'user', content: 'Seconda' },
    { id: 'a2', role: 'assistant', content: 'Risposta due' }
  ]
  chat.transcript = [
    { role: 'user', content: 'Prima' },
    { role: 'assistant', content: 'Risposta uno' },
    { role: 'user', content: 'Seconda' },
    { role: 'assistant', content: 'Risposta due' }
  ]
  saveConversation(chat)
  return chat
}

test('a branch stops at the chosen answer and leaves the original alone', () => {
  loadStore()
  const chat = twoTurns()
  const copy = forkConversation(chat.id, 'a1')!
  assert.notEqual(copy.id, chat.id)
  assert.deepEqual(
    copy.messages.map((m) => m.id),
    ['u1', 'a1']
  )
  assert.equal(copy.transcript.length, 2)
  assert.equal(getConversation(chat.id)!.messages.length, 4)
  assert.equal(getConversation(chat.id)!.transcript.length, 4)
})

test('branching from the last answer copies everything', () => {
  loadStore()
  const chat = twoTurns()
  const copy = forkConversation(chat.id, 'a2')!
  assert.equal(copy.messages.length, 4)
  assert.equal(copy.transcript.length, 4)
})

test('a user message or an unknown id gives no branch', () => {
  loadStore()
  const chat = twoTurns()
  assert.equal(forkConversation(chat.id, 'u1'), null)
  assert.equal(forkConversation(chat.id, 'zzz'), null)
  assert.equal(forkConversation('zzz', 'a1'), null)
})

test('a hidden nudge is not counted as a turn, and follow-ups do not travel', () => {
  loadStore()
  const chat = twoTurns()
  chat.messages[1].seguiti = ['Altro?']
  chat.transcript.splice(2, 0, { role: 'user', content: 'nudge', hidden: true })
  saveConversation(chat)
  const copy = forkConversation(chat.id, 'a1')!
  assert.deepEqual(
    copy.transcript.map((turn) => turn.content),
    ['Prima', 'Risposta uno', 'nudge']
  )
  assert.equal(copy.messages[1].seguiti, undefined)
})

test('after a compaction an answer older than the summary cannot be branched', () => {
  loadStore()
  const chat = twoTurns()
  chat.transcript = [{ role: 'user', content: 'Riassunto della chat fin qui. Altro.' }, ...chat.transcript.slice(2)]
  saveConversation(chat)
  assert.equal(forkConversation(chat.id, 'a1'), null)
})
