// Checks «Export my data»: one page per chat, safe and unique names, no secrets in the settings.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { exportFiles, safeName } from '../src/shared/dataExport'
import { TESTI } from '../src/shared/lingue/index'
import type { PersistedState } from '../src/shared/types'

const words = TESTI.it.dataExport.files

test('file names lose the signs Mac and Windows refuse', () => {
  assert.equal(safeName('Viaggio: Roma/Napoli?', 'chat'), 'Viaggio Roma Napoli')
  assert.equal(safeName('...', 'chat'), 'chat')
})

test('chats become pages, empty and temporary ones are left out, secrets never leave', () => {
  const chat = (id: string, title: string, extra = {}) => ({
    id,
    title,
    mode: 'chat' as const,
    model: 'qwen',
    webSearch: false,
    createdAt: Date.UTC(2026, 11, 13),
    updatedAt: 1,
    transcript: [],
    messages: [
      { id: 'u', role: 'user' as const, content: 'Ciao' },
      { id: 'a', role: 'assistant' as const, content: 'Eccomi' }
    ],
    ...extra
  })
  const state = {
    settings: {
      apiKey: 'segreto',
      telegramToken: 'token',
      calendarUrl: 'https://privato',
      defaultModel: 'qwen',
      quaderni: [{ id: 'p', nome: 'Casa', nota: 'Bagno di 6 mq', consegna: '' }]
    },
    activeId: null,
    conversations: [
      chat('1', 'Il faro'),
      chat('2', 'il faro'),
      chat('3', 'Vuota', { messages: [] }),
      chat('4', 'Fantasma', { temporary: true })
    ],
    prompts: [{ id: 'x', nome: 'Riassunto', testo: 'Riassumi in tre righe.' }]
  } as unknown as PersistedState
  const files = exportFiles(state, words)
  const paths = files.map((file) => file.path)
  assert.deepEqual(paths, [
    'LEGGIMI.md',
    'chat/2026-12-13 Il faro.md',
    'chat/2026-12-13 il faro (2).md',
    'progetti/Casa.md',
    'istruzioni/Riassunto.md',
    'impostazioni.json'
  ])
  assert.match(files[1].text, /\*\*Tu\*\*\n\nCiao/)
  const settings = files.at(-1)!.text
  assert.doesNotMatch(settings, /segreto|token|privato|quaderni/)
  assert.match(settings, /"defaultModel": "qwen"/)
})

test('the text of a project’s documents goes next to its page', () => {
  const state = {
    settings: { defaultModel: 'qwen', quaderni: [{ id: 'p', nome: 'Casa', nota: '' }] },
    activeId: null,
    conversations: []
  } as unknown as PersistedState
  const documents = { p: [{ id: 'd', name: 'Polizza: casa.pdf', text: 'Franchigia 250 euro', addedAt: 1 }] }
  const file = exportFiles(state, words, documents).find((item) => item.path.endsWith('.txt'))
  assert.equal(file?.path, 'progetti/Casa - documenti/Polizza casa.pdf.txt')
  assert.equal(file?.text, 'Franchigia 250 euro')
})
