// Checks projects (`shared/notebooks.ts`): their instructions, and moving chats in and out.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { systemPrompt } from '../src/main/prompts'
import { createService } from '../src/main/service'
import { createConversation, getConversation, getSettings, loadStore, updateSettings } from '../src/main/store'
import { projectsOf, baseNotebook, notebookOf } from '../src/shared/notebooks'

loadStore()
const service = createService(() => {})
// A request from the computer that acts as the server, not from another device.
const here = { remoto: false }

updateSettings({
  quaderni: [
    ...getSettings().quaderni,
    { id: 'bagno', nome: 'Bagno', nota: 'È largo due metri.', consegna: 'Rispondi con i prezzi in euro.' }
  ]
})

test('the earlier notebook stays for loose chats, the others are projects', () => {
  assert.equal(baseNotebook(getSettings().quaderni).id, 'personale')
  assert.deepEqual(
    projectsOf(getSettings().quaderni).map((p) => p.nome),
    ['Bagno']
  )
})

test('a chat born in a project takes its instructions', async () => {
  await service.createConversation({ quadernoId: 'bagno' }, here)
  const chat = createConversation({ quadernoId: 'bagno' })
  assert.equal(chat.quadernoId, 'bagno')
  const project = notebookOf(getSettings(), chat.quadernoId)!
  assert.match(systemPrompt('chat', false, project.nota, project.consegna), /prezzi in euro/)
  // A project that does not exist is not made up.
  assert.equal(createConversation({ quadernoId: 'sparito' }).quadernoId, 'personale')
})

test('a chat moves in and out, and stays if the project is deleted', async () => {
  const chat = createConversation({ quadernoId: 'personale' })
  await service.patchConversation({ id: chat.id, quadernoId: 'bagno' }, here)
  assert.equal(getConversation(chat.id)?.quadernoId, 'bagno')
  await service.patchConversation({ id: chat.id, quadernoId: 'sparito' }, here)
  assert.equal(getConversation(chat.id)?.quadernoId, 'bagno')
  updateSettings({ quaderni: getSettings().quaderni.filter((q) => q.id !== 'bagno'), quadernoId: 'personale' })
  assert.equal(getConversation(chat.id)?.quadernoId, 'personale')
})
