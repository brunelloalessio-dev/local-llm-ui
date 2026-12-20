// Checks which model an automation really answers with: it decides whether a watched folder may be read.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { automationModel } from '../src/shared/notebooks'
import { externalService } from '../src/shared/modelLocation'
import { defaultSettings } from '../src/main/storage/settings'

const settings = {
  ...defaultSettings(),
  defaultModel: 'gemma',
  quadernoId: 'base',
  quaderni: [
    { id: 'base', nome: 'Base', model: '' },
    { id: 'casa', nome: 'Casa', model: 'glm-5:cloud' }
  ] as ReturnType<typeof defaultSettings>['quaderni']
}

test('the automation own model wins over the project and the usual one', () => {
  assert.equal(automationModel(settings, { model: 'qwen', quadernoId: 'casa' }), 'qwen')
})

test('without its own model the automation uses the one of its project', () => {
  assert.equal(automationModel(settings, { quadernoId: 'casa' }), 'glm-5:cloud')
  // A cloud model means the watched folder must not be read.
  assert.ok(externalService(settings, automationModel(settings, { quadernoId: 'casa' })))
})

test('a deleted project falls back to the base one, then to the usual model', () => {
  assert.equal(automationModel(settings, { quadernoId: 'gone' }), 'gemma')
  assert.equal(automationModel(settings, { model: '', quadernoId: 'base' }), 'gemma')
})
