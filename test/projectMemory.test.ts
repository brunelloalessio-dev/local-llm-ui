// A yes on the memory card writes the chat's project note and leaves the other notes alone.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { UiMessage } from '../src/shared/types'
import {
  createConversation,
  decideMemory,
  getConversation,
  getSettings,
  loadStore,
  saveConversation,
  updateSettings
} from '../src/main/store'

test('keeping a proposal writes the project note and not the other one', () => {
  loadStore()
  updateSettings({
    quadernoId: 'personale',
    quaderni: [
      { id: 'personale', nome: 'Personale', nota: 'Vive a Milano' },
      { id: 'casa', nome: 'Casa', nota: 'Il cane si chiama Lillo' }
    ]
  })
  const chat = createConversation({ quadernoId: 'casa' })
  const answer: UiMessage = {
    id: 'r1',
    role: 'assistant',
    content: 'Me lo segno.',
    memoria: { righe: ['Ha un gatto'], stato: 'proposta' }
  }
  saveConversation({ ...getConversation(chat.id)!, messages: [answer] })
  decideMemory(chat.id, 'r1', true)
  const notes = Object.fromEntries(getSettings().quaderni.map((notebook) => [notebook.id, notebook.nota]))
  assert.match(notes.casa, /Ha un gatto/)
  assert.match(notes.casa, /Lillo/)
  assert.equal(notes.personale, 'Vive a Milano')
  assert.equal(getConversation(chat.id)!.messages[0].memoria?.stato, 'tenuta')
})

test('refusing a proposal changes no note', () => {
  loadStore()
  updateSettings({
    quadernoId: 'personale',
    quaderni: [
      { id: 'personale', nome: 'Personale', nota: 'Vive a Milano' },
      { id: 'casa', nome: 'Casa', nota: 'Il cane si chiama Lillo' }
    ]
  })
  const chat = createConversation({ quadernoId: 'casa' })
  const answer: UiMessage = {
    id: 'r1',
    role: 'assistant',
    content: 'Me lo segno.',
    memoria: { righe: ['Ha un gatto'], stato: 'proposta' }
  }
  saveConversation({ ...getConversation(chat.id)!, messages: [answer] })
  decideMemory(chat.id, 'r1', false)
  const notes = Object.fromEntries(getSettings().quaderni.map((notebook) => [notebook.id, notebook.nota]))
  assert.equal(notes.casa, 'Il cane si chiama Lillo')
  assert.equal(notes.personale, 'Vive a Milano')
  assert.equal(getConversation(chat.id)!.messages[0].memoria?.stato, 'scartata')
})
