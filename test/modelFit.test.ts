import assert from 'node:assert/strict'
import { test } from 'node:test'
import { modelFit, shortOfMemory } from '../src/shared/modelSize'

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

test('too little free memory is said only for a model kept here and not loaded yet', () => {
  const status = { sizes: { big: 10e9 }, loaded: [] as string[], available: 6e9, inMemory: 0 }
  assert.equal(shortOfMemory(status, 'big'), true)
  // A loaded model would be unloaded to make room.
  assert.equal(shortOfMemory({ ...status, inMemory: 8e9, loaded: ['other'] }, 'big'), false)
  assert.equal(shortOfMemory({ ...status, loaded: ['big'] }, 'big'), false)
  assert.equal(shortOfMemory({ ...status, available: 20e9 }, 'big'), false)
  assert.equal(shortOfMemory({ ...status, available: undefined }, 'big'), false)
  assert.equal(shortOfMemory(status, 'cloud-model'), false)
})
