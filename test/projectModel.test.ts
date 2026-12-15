// Checks the model of a project (`Notebook.model`): kept from disk and the network, and given to the
// new chats of that project only.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { normalizeNotebooks, projectModel } from '../src/shared/notebooks'
import { receivedSettings } from '../src/shared/requests'
import { createConversation, getSettings, loadStore, updateSettings } from '../src/main/store'

loadStore()

test('a project keeps its model; without one, new chats take the model of Settings', () => {
  const { quaderni } = normalizeNotebooks({
    quaderni: [
      { id: 'personale', nome: 'Personale', nota: '' },
      { id: 'codice', nome: 'Codice', nota: '', model: ' qwen2.5-coder:14b ' }
    ]
  })
  assert.equal(quaderni[1].model, 'qwen2.5-coder:14b')
  assert.equal(quaderni[0].model, undefined)
  const settings = { quaderni, defaultModel: 'gemma4:26b' }
  assert.equal(projectModel(settings, 'codice'), 'qwen2.5-coder:14b')
  assert.equal(projectModel(settings, 'personale'), 'gemma4:26b')
  assert.equal(projectModel(settings, 'sparito'), 'gemma4:26b')
})

test('a new chat in the project starts with its model, without changing the global one', () => {
  const before = getSettings()
  updateSettings({
    defaultModel: 'gemma4:26b',
    quaderni: [...before.quaderni, { id: 'codice', nome: 'Codice', nota: '', model: 'qwen2.5-coder:14b' }]
  })
  assert.equal(createConversation({ quadernoId: 'codice' }).model, 'qwen2.5-coder:14b')
  assert.equal(createConversation({ quadernoId: 'personale' }).model, 'gemma4:26b')
  assert.equal(getSettings().defaultModel, 'gemma4:26b')
  assert.equal(getSettings().numCtx, before.numCtx)
})

test('a project list from the network with a model that is not text is refused whole', () => {
  const sent = [{ id: 'personale', nome: 'P', nota: '', model: 42 }]
  assert.equal(receivedSettings({ quaderni: sent }).quaderni, undefined)
})
