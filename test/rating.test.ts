// Checks the mark on an answer (good / to improve) and the deeper web search line of the prompt.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { systemPrompt } from '../src/main/prompts'
import { createService } from '../src/main/service'
import { createConversation, loadStore } from '../src/main/store'

loadStore()
const service = createService(() => {})
const fromOutside = { remoto: true }

test('an answer can be marked, unmarked, and a user message or a wrong word changes nothing', () => {
  const chat = createConversation()
  chat.messages = [
    { id: 'u', role: 'user', content: 'Ciao' },
    { id: 'a', role: 'assistant', content: 'Eccomi' }
  ]
  const vote = (messageId: string, value: unknown) =>
    service.valutaRisposta({ conversationId: chat.id, messageId, vote: value }, fromOutside)
  vote('a', 'good')
  assert.equal(chat.messages[1].feedback, 'good')
  vote('a', 'bad')
  assert.equal(chat.messages[1].feedback, 'bad')
  vote('u', 'good')
  assert.equal(chat.messages[0].feedback, undefined)
  vote('a', { toString: 1 })
  assert.equal(chat.messages[1].feedback, undefined)
})

test('a bad mark keeps a known reason, and loses it with another vote', () => {
  const chat = createConversation()
  chat.messages = [
    { id: 'u', role: 'user', content: 'Quanto fa 2+2?' },
    { id: 'a', role: 'assistant', content: '5' }
  ]
  const vote = (value: unknown, reason?: unknown) =>
    service.valutaRisposta({ conversationId: chat.id, messageId: 'a', vote: value, reason }, fromOutside)
  vote('bad', 'wrong')
  assert.equal(chat.messages[1].feedbackReason, 'wrong')
  vote('bad', 'nonsense')
  assert.equal(chat.messages[1].feedbackReason, undefined)
  vote('bad', 'long')
  vote('good', 'long')
  assert.equal(chat.messages[1].feedback, 'good')
  assert.equal(chat.messages[1].feedbackReason, undefined)
})

test('the deeper search line is in the prompt only when asked, and only with Web on', () => {
  const line = /Ricerca approfondita/
  assert.match(systemPrompt('chat', true, '', '', '', false, false, false, true), line)
  assert.doesNotMatch(systemPrompt('chat', true), line)
  assert.doesNotMatch(systemPrompt('chat', false, '', '', '', false, false, false, true), line)
})
