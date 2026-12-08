// Checks projects (`shared/notebooks.ts`): their instructions, and moving chats in and out.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { systemPrompt } from '../src/main/prompts'
import { createService } from '../src/main/service'
import { createConversation, getConversation, getSettings, loadStore, updateSettings } from '../src/main/store'
import { projectsOf, baseNotebook, notebookOf } from '../src/shared/notebooks'

loadStore()
const servizio = createService(() => {})
// A request from the computer that acts as the server, not from another device.
const qui = { remoto: false }

updateSettings({
  quaderni: [
    ...getSettings().quaderni,
    { id: 'bagno', nome: 'Bagno', nota: 'È largo due metri.', consegna: 'Rispondi con i prezzi in euro.' }
  ]
})

test('il quaderno di prima resta per le chat sciolte, gli altri sono progetti', () => {
  assert.equal(baseNotebook(getSettings().quaderni).id, 'personale')
  assert.deepEqual(projectsOf(getSettings().quaderni).map((p) => p.nome), ['Bagno'])
})

test('una chat nata in un progetto ne prende le istruzioni', async () => {
  await servizio.createConversation({ quadernoId: 'bagno' }, qui)
  const chat = createConversation({ quadernoId: 'bagno' })
  assert.equal(chat.quadernoId, 'bagno')
  const progetto = notebookOf(getSettings(), chat.quadernoId)!
  assert.match(systemPrompt('chat', false, progetto.nota, progetto.consegna), /prezzi in euro/)
  // A project that does not exist is not made up.
  assert.equal(createConversation({ quadernoId: 'sparito' }).quadernoId, 'personale')
})

test('una chat si sposta dentro e fuori, e resta se il progetto si elimina', async () => {
  const chat = createConversation({ quadernoId: 'personale' })
  await servizio.patchConversation({ id: chat.id, quadernoId: 'bagno' }, qui)
  assert.equal(getConversation(chat.id)?.quadernoId, 'bagno')
  await servizio.patchConversation({ id: chat.id, quadernoId: 'sparito' }, qui)
  assert.equal(getConversation(chat.id)?.quadernoId, 'bagno')
  updateSettings({ quaderni: getSettings().quaderni.filter((q) => q.id !== 'bagno'), quadernoId: 'personale' })
  assert.equal(getConversation(chat.id)?.quadernoId, 'personale')
})
