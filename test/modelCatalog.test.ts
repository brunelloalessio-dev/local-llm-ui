// Checks the list of «Download a model»: the suggested model first, the installed ones left out.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MODEL_CATALOG, catalogFor, validModelName } from '../src/shared/modelCatalog'

test('the model suggested for this computer comes first, and installed ones are left out', () => {
  const list = catalogFor('gemma4:12b-it-qat', ['gemma4:e2b-it-qat:latest', 'qwen3.5:9b'])
  assert.equal(list[0].name, 'gemma4:12b-it-qat')
  assert.ok(!list.some((model) => model.name === 'qwen3.5:9b'))
  assert.equal(list.length, MODEL_CATALOG.length - 2)
  assert.equal(
    catalogFor(
      'altro',
      MODEL_CATALOG.map((model) => model.name)
    ).length,
    0
  )
})

test('a typed name is checked as the computer checks it', () => {
  assert.equal(validModelName('llama3.2:3b'), true)
  assert.equal(validModelName('utente/modello:tag'), true)
  assert.equal(validModelName('nome con spazi'), false)
  assert.equal(validModelName(''), false)
})
