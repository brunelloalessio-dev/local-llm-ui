import assert from 'node:assert/strict'
import { test } from 'node:test'
import { systemPrompt } from '../src/main/prompts'
import { contestoDi, testoDelTurno } from '../src/shared/contesto'
import { servizioEsterno } from '../src/shared/modello'
import type { Conversation } from '../src/shared/types'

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
  assert.equal(servizioEsterno(base), null)
  assert.equal(servizioEsterno({ ...base, provider: 'openai' }), 'openrouter.ai')
  assert.equal(servizioEsterno({ ...base, provider: 'openai', openaiBaseUrl: 'localhost:1234/v1' }), null)
})
