// An answer cut by a crash or a forced quit (`main/reply/unfinished.ts`): what it wrote stays, and the next
// start closes it with «Continue».
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createConversation, getConversation, loadStore, saveConversation } from '../src/main/store'
import { clearUnfinished, markUnfinished, recoverUnfinished, saveProgress } from '../src/main/reply/unfinished'

loadStore()

/**
 * A chat with a question and an answer being written.
 *
 * @param written - what the answer has so far
 * @returns the chat and the answer's id
 */
function half(written: string) {
  const chat = getConversation(createConversation().id)!
  chat.messages.push(
    { id: 'q', role: 'user', content: 'Quanto costa?' },
    { id: 'a', role: 'assistant', content: written }
  )
  chat.transcript.push({ role: 'user', content: 'Quanto costa?' })
  return chat
}

test('a half answer left by a crash is closed as interrupted, and the model gets what it wrote', () => {
  const chat = half('Il premio annuo è di')
  saveProgress({ conversation: chat, draft: chat.messages[1], roundStart: 0, openRound: null })
  assert.equal(recoverUnfinished(), true)
  const after = getConversation(chat.id)!
  assert.equal(after.messages[1].paused, 'error')
  assert.equal(after.messages[1].error, 'Fioca si è chiusa mentre scriveva.')
  assert.deepEqual(after.transcript.at(-1), { role: 'assistant', content: 'Il premio annuo è di' })
  // The mark is gone: the next start does nothing.
  assert.equal(recoverUnfinished(), false)
})

test('an open round of tools is dropped from the model’s context, as Stop does', () => {
  const chat = half('Cerco. Ho trovato che')
  chat.transcript.push({ role: 'assistant', content: 'Cerco.', tool_calls: [] }, { role: 'tool', content: 'x' })
  saveConversation(chat)
  markUnfinished({ conversationId: chat.id, messageId: 'a', roundStart: 7, openRound: 1 })
  assert.equal(recoverUnfinished(), true)
  assert.deepEqual(getConversation(chat.id)!.transcript.slice(1), [{ role: 'assistant', content: 'Ho trovato che' }])
})

test('an answer that ended, with an error or stopped, is left alone; with no text it gets only the error', () => {
  const ended = half('Fatto.')
  ended.messages[1].paused = 'stopped'
  saveConversation(ended)
  markUnfinished({ conversationId: ended.id, messageId: 'a', roundStart: 0, openRound: null })
  assert.equal(recoverUnfinished(), false)
  const empty = half('')
  saveConversation(empty)
  markUnfinished({ conversationId: empty.id, messageId: 'a', roundStart: 0, openRound: null })
  assert.equal(recoverUnfinished(), true)
  assert.equal(getConversation(empty.id)!.messages[1].paused, undefined)
  assert.ok(getConversation(empty.id)!.messages[1].error)
  clearUnfinished()
})

test('an answer that ends removes only its own mark', () => {
  const chat = half('Scrivo')
  saveProgress({ conversation: chat, draft: chat.messages[1], roundStart: 0, openRound: null })
  clearUnfinished('another-answer')
  assert.equal(recoverUnfinished(), true)
})
