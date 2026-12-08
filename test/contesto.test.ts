// Checks how full the context is, that the time goes at the end of the message and not in the system
// prompt, and where the questions go (`shared/contesto.ts`, `shared/modello.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { systemPrompt } from '../src/main/prompts'
import { contestoDi, testoDelTurno } from '../src/shared/contesto'
import { servizioEsterno } from '../src/shared/modello'
import type { Conversation } from '../src/shared/types'

/**
 * A chat with a single message.
 *
 * @param parole Length of the message in characters.
 * @param token Count of the context as the model gave it, if any.
 */
function chat(parole: number, token?: number): Conversation {
  return {
    id: 'c',
    title: 't',
    mode: 'chat',
    model: 'm',
    webSearch: false,
    createdAt: 0,
    updatedAt: 0,
    messages: [],
    transcript: [{ role: 'user', content: 'a'.repeat(parole) }],
    contestoToken: token
  }
}

test('due scambi brevi non sono una chat lunga', () => {
  assert.equal(contestoDi(chat(600), 16384, false).quasiPieno, false)
})

test('il conto del modello vale più della stima', () => {
  assert.deepEqual(contestoDi(chat(10, 12_000), 16384, false), { quota: 12_000 / 16384, quasiPieno: true })
  assert.equal(contestoDi(chat(60_000), 16384, false).quasiPieno, true)
})

test('con un servizio esterno non si inventa una percentuale', () => {
  assert.deepEqual(contestoDi(chat(60_000), 16384, true), { quota: null, quasiPieno: false })
})

test('l’ora va in coda al messaggio e non nelle istruzioni', () => {
  assert.equal(testoDelTurno({ role: 'user', content: 'ciao', ora: '15:01' }), 'ciao\n\n[ora: 15:01]')
  assert.equal(testoDelTurno({ role: 'user', content: 'ciao' }), 'ciao')
  const istruzioni = systemPrompt('chat', false)
  assert.doesNotMatch(istruzioni, /\d{1,2}:\d{2}/)
  assert.match(istruzioni, /gira sul computer/)
  assert.doesNotMatch(systemPrompt('chat', false, '', '', '', true), /gira sul computer/)
})

test('si dice dove vanno le domande', () => {
  const base = { provider: 'ollama' as const, ollamaUrl: 'http://127.0.0.1:11434', openaiBaseUrl: 'https://openrouter.ai/api/v1' }
  assert.equal(servizioEsterno(base, 'gemma4:12b'), null)
  assert.equal(servizioEsterno({ ...base, provider: 'openai' }, 'm'), 'openrouter.ai')
  assert.equal(servizioEsterno({ ...base, provider: 'openai', openaiBaseUrl: 'localhost:1234/v1' }, 'm'), null)
})

test('un modello di Ollama Cloud va online anche con Ollama su questo computer', () => {
  const base = { provider: 'ollama' as const, ollamaUrl: 'http://127.0.0.1:11434', openaiBaseUrl: '' }
  for (const nome of ['gpt-oss:120b-cloud', 'glm-4.6:cloud', 'GPT-OSS:20B-CLOUD']) {
    assert.equal(servizioEsterno(base, nome), 'Ollama Cloud', nome)
  }
  // Also from a server in OpenAI format on this computer, which may be Ollama.
  assert.equal(servizioEsterno({ ...base, provider: 'openai', openaiBaseUrl: 'localhost:11434/v1' }, 'x:cloud'), 'Ollama Cloud')
  // With any name at all, Ollama says so.
  assert.equal(servizioEsterno(base, 'mio', ['mio:latest']), 'Ollama Cloud')
  assert.equal(servizioEsterno(base, 'mio', ['altro']), null)
  for (const nome of ['', 'cloudy:7b', 'nuvola-cloud:latest', 'gemma4:12b']) assert.equal(servizioEsterno(base, nome), null, nome)
})
