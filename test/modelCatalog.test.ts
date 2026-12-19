// Checks the list of «Download a model»: the suggested model first, the installed ones left out.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MODEL_CATALOG, catalogFor, validModelName } from '../src/shared/modelCatalog'

test('the model suggested for this computer comes first, and installed ones are left out', () => {
  const list = catalogFor('gemma4:12b-it-qat', ['gemma4:e2b-it-qat:latest', 'qwen3.5:9b'])
  assert.equal(list[0].name, 'gemma4:12b-it-qat')
  assert.ok(!list.some((model) => model.name === 'qwen3.5:9b'))
  // Off Apple Silicon no MLX variant is offered.
  assert.ok(!list.some((model) => model.mlx))
  assert.equal(list.length, MODEL_CATALOG.filter((model) => !model.mlx).length - 2)
  assert.equal(
    catalogFor(
      'altro',
      MODEL_CATALOG.map((model) => model.name)
    ).length,
    0
  )
})

test('on Apple Silicon the MLX variant comes right before its GGUF, and stays when only the GGUF is there', () => {
  const list = catalogFor('gemma4:26b-a4b-it-qat', ['gemma4:12b-mlx'], true)
  assert.deepEqual(
    list.slice(0, 2).map((model) => model.name),
    ['gemma4:26b-mlx', 'gemma4:26b-a4b-it-qat']
  )
  assert.equal(list[0].mlx, true)
  assert.equal(list[0].use, 'daily')
  assert.ok(!list.some((model) => model.name === 'gemma4:12b-mlx'))
  // The small one has no MLX variant: it stays alone.
  assert.equal(list.filter((model) => model.name.startsWith('gemma4:e2b')).length, 1)
  const onlyGguf = catalogFor('x', ['gemma4:26b-a4b-it-qat'], true)
  assert.ok(onlyGguf.some((model) => model.name === 'gemma4:26b-mlx'))
})

test('the weight of an MLX variant is known by name', () => {
  assert.equal(MODEL_CATALOG.find((model) => model.name === 'gemma4:26b-mlx')?.bytes, 18e9)
})

test('a typed name is checked as the computer checks it', () => {
  assert.equal(validModelName('llama3.2:3b'), true)
  assert.equal(validModelName('utente/modello:tag'), true)
  assert.equal(validModelName('nome con spazi'), false)
  assert.equal(validModelName(''), false)
})
