// Checks how full the context is, that the time goes at the end of the message and not in the system
// prompt, and where the questions go (`shared/context.ts`, `shared/modelLocation.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { systemPrompt } from '../src/main/prompts'
import { contextOf, contextParts, turnText } from '../src/shared/context'
import { externalService, isHomeAddress } from '../src/shared/modelLocation'
import type { Conversation } from '../src/shared/types'

/**
 * A chat with a single message.
 *
 * @param length Length of the message in characters.
 * @param tokens Count of the context as the model gave it, if any.
 */
function chat(length: number, tokens?: number): Conversation {
  return {
    id: 'c',
    title: 't',
    mode: 'chat',
    model: 'm',
    webSearch: false,
    createdAt: 0,
    updatedAt: 0,
    messages: [],
    transcript: [{ role: 'user', content: 'a'.repeat(length) }],
    contestoToken: tokens
  }
}

test('two short exchanges are not a long chat', () => {
  assert.equal(contextOf(chat(600), 16384, false).quasiPieno, false)
})

test('the model’s count is worth more than the estimate', () => {
  assert.deepEqual(contextOf(chat(10, 12_000), 16384, false), { quota: 12_000 / 16384, quasiPieno: true })
  assert.equal(contextOf(chat(60_000), 16384, false).quasiPieno, true)
})

test('with an external service no percentage is made up', () => {
  assert.deepEqual(contextOf(chat(60_000), 16384, true), { quota: null, quasiPieno: false })
})

test('the time goes at the end of the message and not in the instructions', () => {
  assert.equal(turnText({ role: 'user', content: 'ciao', ora: '15:01' }), 'ciao\n\n[ora: 15:01]')
  assert.equal(turnText({ role: 'user', content: 'ciao' }), 'ciao')
  const instructions = systemPrompt('chat', false)
  assert.doesNotMatch(instructions, /\d{1,2}:\d{2}/)
  assert.match(instructions, /gira sul computer/)
  assert.doesNotMatch(systemPrompt('chat', false, '', '', '', true), /gira sul computer/)
})

test('it says where the questions go', () => {
  const base = {
    provider: 'ollama' as const,
    ollamaUrl: 'http://127.0.0.1:11434',
    openaiBaseUrl: 'https://openrouter.ai/api/v1'
  }
  assert.equal(externalService(base, 'gemma4:12b'), null)
  assert.equal(externalService({ ...base, provider: 'openai' }, 'm'), 'openrouter.ai')
  assert.equal(externalService({ ...base, provider: 'openai', openaiBaseUrl: 'localhost:1234/v1' }, 'm'), null)
})

test('an Ollama Cloud model goes online even with Ollama on this computer', () => {
  const base = { provider: 'ollama' as const, ollamaUrl: 'http://127.0.0.1:11434', openaiBaseUrl: '' }
  for (const name of ['gpt-oss:120b-cloud', 'glm-4.6:cloud', 'GPT-OSS:20B-CLOUD']) {
    assert.equal(externalService(base, name), 'Ollama Cloud', name)
  }
  // Also from a server in OpenAI format on this computer, which may be Ollama.
  assert.equal(
    externalService({ ...base, provider: 'openai', openaiBaseUrl: 'localhost:11434/v1' }, 'x:cloud'),
    'Ollama Cloud'
  )
  // With any name at all, Ollama says so.
  assert.equal(externalService(base, 'mio', ['mio:latest']), 'Ollama Cloud')
  assert.equal(externalService(base, 'mio', ['altro']), null)
  for (const name of ['', 'cloudy:7b', 'nuvola-cloud:latest', 'gemma4:12b'])
    assert.equal(externalService(base, name), null, name)
})

test('a computer on the home network is told apart from the internet', () => {
  for (const name of ['192.168.1.20', '10.0.0.5', '172.16.0.1', '172.31.9.9', 'studio.local', '[fd12:3456::1]'])
    assert.equal(isHomeAddress(name), true, name)
  for (const name of [
    'openrouter.ai',
    'Ollama Cloud',
    '172.32.0.1',
    '100.64.0.1',
    '8.8.8.8',
    '10.example.com',
    'local'
  ])
    assert.equal(isHomeAddress(name), false, name)
  const home = { provider: 'ollama' as const, ollamaUrl: 'http://192.168.1.20:11434', openaiBaseUrl: '' }
  assert.equal(externalService(home, 'gemma4:12b'), '192.168.1.20')
  // The computer at home passes a cloud model on to the internet.
  assert.equal(externalService(home, 'glm-5:cloud'), 'Ollama Cloud')
})

test('with external programs the model is not told that files can only be attached', () => {
  const attach = /solo se il loro contenuto è nel messaggio/
  assert.match(systemPrompt('chat', false), attach)
  assert.doesNotMatch(systemPrompt('chat', false, '', '', '', false, false, true), attach)
})

test('the context sheet splits the tokens into base, chat and free room', () => {
  const counted = contextParts(chat(100, 10_000), 20_000)
  assert.deepEqual(counted, { base: 7300, chat: 2700, free: 10_000, compactAt: 70 })
  // A count smaller than the base never gives a negative chat.
  assert.equal(contextParts(chat(10, 500), 8000).chat, 0)
})

test('a short chat already counts the instructions and tools, so the share does not jump once the model counts', () => {
  const guess = contextOf(chat(100), 32768, false).quota ?? 0
  const counted = contextOf(chat(100, 7400), 32768, false).quota ?? 0
  // The estimate and the model's own count stay within a point of each other on a short chat.
  assert.ok(Math.abs(guess - counted) < 0.01, `${guess} vs ${counted}`)
  assert.ok(guess > 0.2, 'about 7,300 of 32,768 tokens')
})
