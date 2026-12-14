import assert from 'node:assert/strict'
import { test } from 'node:test'
import { modelFit } from '../src/shared/modelSize'

test('a model fits up to 60% of memory, is tight up to 80%, then too big', () => {
  const memory = 16 * 1024 ** 3
  assert.equal(modelFit(0.5 * memory, memory), 'fits')
  assert.equal(modelFit(0.6 * memory, memory), 'fits')
  assert.equal(modelFit(0.7 * memory, memory), 'tight')
  assert.equal(modelFit(0.9 * memory, memory), 'tooBig')
})

test('without memory or size nothing is judged', () => {
  assert.equal(modelFit(1e9, null), null)
  assert.equal(modelFit(1e9, undefined), null)
  assert.equal(modelFit(0, 1e10), null)
})
